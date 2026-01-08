import sys
import json
import pdfplumber
import os
import re
import webbrowser
import urllib.parse
from openpyxl import load_workbook, Workbook

def extract_and_update(pdf_path, excel_path):
    extraction_results = {
        "fee": None,
        "status": "pending",
        "debug_notes": []
    }

    try:
        # 1. Extract Data
        with pdfplumber.open(pdf_path) as pdf:
            # --- Page 14: Fee ---
            if len(pdf.pages) >= 14:
                p14_text = pdf.pages[13].extract_text()
                if p14_text:
                    lines = p14_text.split('\n')
                    marker_found_idx = -1
                    marker_fragment = "other arrangements (flat fee or otherwise)"
                    
                    for i, line in enumerate(lines):
                        if marker_fragment.lower() in line.lower():
                            marker_found_idx = i
                            break
                    
                    if marker_found_idx != -1 and marker_found_idx + 1 < len(lines):
                        raw_fee_line = lines[marker_found_idx + 1]
                        # Extract numbers (and decimals) only
                        match = re.search(r"[\d\.,]+", raw_fee_line)
                        if match:
                           extraction_results["fee"] = match.group(0)
                        else:
                            extraction_results["debug_notes"].append("Marker found but no numbers on next line.")
                    else:
                        extraction_results["debug_notes"].append("Fee marker text not found on Page 14.")
            else:
                 extraction_results["debug_notes"].append("PDF has fewer than 14 pages.")

        # 2. Update Excel
        os.makedirs(os.path.dirname(excel_path), exist_ok=True)

        if not os.path.exists(excel_path):
            wb = Workbook()
        else:
            try:
                wb = load_workbook(excel_path)
            except Exception:
                wb = Workbook()

        ws = wb.active
        
        # Write values
        # Only Fee to A2
        if extraction_results["fee"]:
            ws['A2'] = extraction_results["fee"]
        
        wb.save(excel_path)
        
        extraction_results["status"] = "success"

        # 3. Open Outlook (Mailto)
        try:
            subject = "AA Updated"
            # Body with only Fee
            body = f"We have updated the following:\n\nFee: {extraction_results['fee'] or 'Not Found'}"
            
            # URL encode params
            params = {
                "subject": subject,
                "body": body
            }
            query_string = urllib.parse.urlencode(params).replace("+", "%20")
            mailto_link = f"mailto:?{query_string}"
            
            # Open default mail client
            webbrowser.open(mailto_link)
            
        except Exception as mail_err:
             extraction_results["debug_notes"].append(f"Failed to open mail client: {mail_err}")

        return extraction_results

    except Exception as e:
        return {"error": str(e), "status": "failed"}

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Missing arguments"}))
        sys.exit(1)
        
    pdf_path = sys.argv[1]
    # Hardcoded path as requested
    excel_path = r"C:\Users\JoshuaBajorek\Desktop\Claude Code\Claude Code.xlsx"
    
    result = extract_and_update(pdf_path, excel_path)
    print(json.dumps(result))
