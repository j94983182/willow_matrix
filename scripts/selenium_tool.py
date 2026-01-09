import sys
import json
import docx
import os
import re
import webbrowser
import urllib.parse
from openpyxl import load_workbook, Workbook
from openpyxl.styles import Font
import google.generativeai as genai
from dotenv import load_dotenv

def extract_and_update(doc_path, excel_path):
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
        
        # 1. Extract Text from DOCX
        # We will extract text from Paragraphs and Tables
        
        doc_text_content = ""
        
        try:
            doc = docx.Document(doc_path)
            
            # Extract Paragraphs
            doc_text_content += "\n--- DOC CONTENT ---\n"
            for para in doc.paragraphs:
                if para.text.strip():
                   doc_text_content += para.text + "\n"
            
            # Extract Tables (often where fees are)
            doc_text_content += "\n--- TABLE CONTENT ---\n"
            for table in doc.tables:
                for row in table.rows:
                    row_text = []
                    for cell in row.cells:
                        if cell.text.strip():
                            row_text.append(cell.text.strip())
                    if row_text:
                        doc_text_content += " | ".join(row_text) + "\n"
                        
        except Exception as doc_err:
             extraction_results["debug_notes"].append(f"Error reading .docx: {doc_err}")
             return {"error": f"Failed to read .docx file: {doc_err}", "status": "failed"}

        if not doc_text_content:
             return {"error": "No text could be extracted from the document.", "status": "failed"}

        # DEBUG: Write extracted text to file for User Verification
        debug_path = os.path.join(os.path.dirname(excel_path), "debug_extracted_text.txt")
        with open(debug_path, "w", encoding="utf-8") as f:
            f.write(doc_text_content)

        # DEBUG: Print extracted text to stderr
        import sys
        print("=" * 50, file=sys.stderr)
        print("EXTRACTED DOC TEXT:", file=sys.stderr)
        print(doc_text_content[:3000], file=sys.stderr)  # First 3000 chars
        print("=" * 50, file=sys.stderr)

        # 2. Query Gemini
        prompt = f"""
        Analyze the following text extracted from an Advisory Agreement and extract the specific data points.
        Return ONLY a raw JSON object. No markdown.

        CRITICAL INSTRUCTIONS:
        1. **Fee:** Look at the "Annualized Investment Advisory Fee" table. IF EMPTY, look immediately below at "Other Arrangements" or "Flat Fee". (Target value in text is often like 'Flat 1%' or similar).
        2. **Client Name:** Distinguish between the "Entity/Trust Name" (often Top line) and the "Signer Name" (often Bottom line).
        3. **Date:** Use the "Effective Date" found on Page 1.

        Data Points to Extract:

        1. "Client Entity Name" -> The legal name of the trust or entity (e.g., "Ted Smith Trust").
        2. "Authorized Signer" -> The name of the person signing (e.g., "Joshua Bajorek").
        3. "Rep Code" -> Look for a Rep Code (e.g., "TSM") usually on Page 1 or with the rep signature.
        4. "Effective Date" -> The date the agreement is effective (MM/DD/YYYY).
        5. "Account Type" -> Combine Discretionary/Non-Discretionary AND Wrap/Non-Wrap status (e.g., "Discretionary Wrap").
        6. "Fee Structure" -> The fee percentage or arrangement (e.g., "Flat 1%", "Tiered", "1.00%"). PRIORITIZE "Other Arrangements" if standard table is empty.
        7. "Account Number" -> Look for "Account Number" in registration tables.
        8. "ADV Received Date" -> Look for "date received ADV".
        9. "Client Signed P11" -> "Yes" if signature/date present on Agreement page (approx Page 11), else "No".
        10. "Client Signed P14" -> "Yes" if signature/date present on Fee page (approx Page 13-14), else "No".

        If a value is absolutely not found, return "Not Found".

        Extracted Document Text:
        {doc_text_content}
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
        # Use new 'Fee Structure' key
        extraction_results["fee"] = data.get('Fee Structure', 'Not Found')

        # 3. Update Excel
        os.makedirs(os.path.dirname(excel_path), exist_ok=True)
        
        # Open or Create Workbook
        if os.path.exists(excel_path):
             try:
                 wb = load_workbook(excel_path)
             except:
                 wb = Workbook()
        else:
             wb = Workbook()
             
        ws = wb.active
        
        # Define Fixed Headers for the Master List
        HEADERS = [
            "Client Entity Name",
            "Authorized Signer",
            "Rep Code",
            "Effective Date",
            "Account Type",
            "Fee Structure",
            "Account Number",
            "ADV Received Date",
            "Client Signed P11",
            "Client Signed P14"
        ]
        
        # Check if headers exist (row 1), if not, write them
        if ws.max_row == 0 or (ws.max_row == 1 and ws['A1'].value is None):
            for col_num, header in enumerate(HEADERS, 1):
                cell = ws.cell(row=1, column=col_num, value=header)
                cell.font = Font(bold=True)
        
        # Check if headers match what we expect (Optional safety, or just append)
        # We will just append to the next row based on our definition
        
        # Prepare row data
        next_row = ws.max_row + 1
        
        # Map Gemini keys to our Ordered Headers
        for col_num, header in enumerate(HEADERS, 1):
            # Gemini keys usually match the headers due to prompt, but use .get() for safety
            val = data.get(header, "") 
            
            # Fallback checks if Gemini used slight variations (robustness)
            if not val and header == "Fee Structure":
                val = data.get("Fee Amount", "") or data.get("Fee", "")
            
            ws.cell(row=next_row, column=col_num, value=val)
            
        # Adjust column widths for readability
        for col in range(1, len(HEADERS) + 1):
             ws.column_dimensions[chr(64 + col)].width = 25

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
        
    doc_path = sys.argv[1]
    # Hardcoded path as requested
    excel_path = r"C:\Users\JoshuaBajorek\Desktop\Advisory Agent.xlsx"
    
    result = extract_and_update(doc_path, excel_path)
    print(json.dumps(result))
