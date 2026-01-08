import sys
import json
import pdfplumber
import os
import re
import webbrowser
import urllib.parse
from openpyxl import load_workbook, Workbook
from openpyxl.styles import Font
import google.generativeai as genai
from dotenv import load_dotenv

def extract_and_update(pdf_path, excel_path):
    extraction_results = {
        "fee": None, # Kept for backward compatibility with frontend
        "gemini_data": {},
        "status": "pending",
        "debug_notes": []
    }

    # Load env vars from .env.local explicitly
    # Script is in /scripts, .env.local is in root
    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env.local')
    load_dotenv(env_path)

    # Initialize Gemini
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        return {"error": "GEMINI_API_KEY not found in environment", "status": "failed"}

    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel('models/gemini-2.0-flash')
        
        # 1. Extract Text from Specific Pages
        # Pages handling (0-indexed):
        # Page 1 -> 0
        # Page 10 -> 9
        # Page 11 -> 10
        # Page 12 -> 11
        # Page 13 -> 12
        # Page 14 -> 13
        target_pages = {
            0: "Page 1",
            9: "Page 10",
            10: "Page 11",
            11: "Page 12", 
            12: "Page 13", 
            13: "Page 14"
        }
        
        pdf_text_content = ""
        
        with pdfplumber.open(pdf_path) as pdf:
            total_pages = len(pdf.pages)
            for page_idx, page_label in target_pages.items():
                if page_idx < total_pages:
                    text = pdf.pages[page_idx].extract_text()
                    if text:
                        pdf_text_content += f"\n--- {page_label} ---\n{text}\n"
                    else:
                        extraction_results["debug_notes"].append(f"No text extracted from {page_label}")
                else:
                    extraction_results["debug_notes"].append(f"{page_label} does not exist in PDF")

        if not pdf_text_content:
             return {"error": "No text could be extracted from the target pages.", "status": "failed"}

        # DEBUG: Print extracted text to stderr
        import sys
        print("=" * 50, file=sys.stderr)
        print("EXTRACTED PDF TEXT:", file=sys.stderr)
        print(pdf_text_content[:3000], file=sys.stderr)  # First 3000 chars
        print("=" * 50, file=sys.stderr)

        # 2. Query Gemini
        prompt = f"""
        Analyze the following text extracted from an advisory financial document and extract the specific data points.
        Return ONLY a raw JSON object. No markdown.

        Data Points to Extract (Use these specific hints):

        1. "Discretionary or Non-Discretionary" (Page 1) -> Look at the top right header. Only return "Discretionary" if you see "Discretionary Advisory Agreement", or "Non-Discretionary" if you see that.
        2. "Wrap or Non-Wrap" (Page 1) -> Look at the top right header under the agreement title. Return "Wrap" if you see "WRAP Fee Arrangement", otherwise "Non-Wrap".
        3. "Client Name" (Page 1) -> The name is visually located ABOVE the label "Print Client Name (Trustee or Authorized Signor)". In the text stream, it might appear just before or after that label. Example from document: "Josh Bajorek" is above that line. Extract the name found in that context.
        4. "Effective Date" (Page 1) -> Look for the paragraph starting "This agreement...". Find the phrase "effective date of". The date (e.g., 01/08/2026) will be immediately after that phrase.
        5. "ADV Received Date" (Page 10) -> Look for the text "date received ADV". Extract the date associated with it.
        6. "Client Signed & Dated (Page 11)" -> Return "Yes" if you see a signature line being filled or a date next to a signature on Page 11, otherwise "No".
        7. "Account Number" (Page 12) -> Look for the section/table with "Account Registration Name & Type". Extract the value corresponding to "Account Number" or any number listed in that account grid.
        8. "Fee Type" (Page 13) -> Look for "Other Arrangements (flat fee or otherwise)". If the text mentions "flat fee", return "Flat". If it mentions "tiered", return "Tiered".
        9. "Fee Amount" (Page 13) -> Look for the percentage value (e.g. "1%", "1.00%") listed under or near the "Other Arrangements" or "Investment Advisory Fee" section.
        10. "Client Signed & Dated (Page 14)" -> Return "Yes" if you see a signature/date on Page 14, otherwise "No".

        If a value is absolutely not found, return "Not Found".

        Extracted Document Text:
        {pdf_text_content}
        """

        response = model.generate_content(prompt)
        
        # Clean response (remove markdown code blocks if present)
        response_text = response.text.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
            
        data = json.loads(response_text)
        extraction_results["gemini_data"] = data
        
        # Set "fee" top level key for the Frontend History Card
        # Combine Type and Amount for display
        fee_display = f"{data.get('Fee Amount', '')} ({data.get('Fee Type', '')})"
        extraction_results["fee"] = fee_display.strip()

        # 3. Update Excel
        os.makedirs(os.path.dirname(excel_path), exist_ok=True)
        
        # Always create new workbook or overwrite active sheet for cleanliness as requested
        # "i want it clean and simple to read" -> Header Col A, Value Col B
        if os.path.exists(excel_path):
             try:
                 wb = load_workbook(excel_path)
             except:
                 wb = Workbook()
        else:
             wb = Workbook()
             
        ws = wb.active
        ws.delete_rows(1, ws.max_row + 1) # Clear sheet
        
        # Headers
        ws['A1'] = "Data Point"
        ws['B1'] = "Value"
        ws['A1'].font = Font(bold=True)
        ws['B1'].font = Font(bold=True)
        
        row = 2
        for key, value in data.items():
            ws[f'A{row}'] = key
            ws[f'B{row}'] = value
            row += 1
            
        # Adjust column widths
        ws.column_dimensions['A'].width = 30
        ws.column_dimensions['B'].width = 40

        wb.save(excel_path)
        
        extraction_results["status"] = "success"

        # 4. Open Outlook (Mailto)
        try:
            subject = "AA Updated - Analysis Complete"
            
            # Use %0D%0A for newlines in mailto body
            body_lines = ["Advisory Agent Analysis Results:", ""]
            for key, value in data.items():
                body_lines.append(f"{key}: {value}")
            
            body_text = "\n".join(body_lines)
            
            params = {
                "subject": subject,
                "body": body_text
            }
            query_string = urllib.parse.urlencode(params).replace("+", "%20")
            mailto_link = f"mailto:?{query_string}"
            
            webbrowser.open(mailto_link)
            
        except Exception as mail_err:
             extraction_results["debug_notes"].append(f"Failed to open mail client: {mail_err}")

        return extraction_results

    except Exception as e:
        return {"error": str(e), "status": "failed", "debug_notes": extraction_results["debug_notes"]}

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Missing arguments"}))
        sys.exit(1)
        
    pdf_path = sys.argv[1]
    # Hardcoded path as requested
    excel_path = r"C:\Users\JoshuaBajorek\Desktop\Claude Code\Claude Code.xlsx"
    
    result = extract_and_update(pdf_path, excel_path)
    print(json.dumps(result))
