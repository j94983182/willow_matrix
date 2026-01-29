import { type NextRequest, NextResponse } from "next/server";

interface SECFiling {
  companyName: string;
  cik: string;
  filingDate: string;
  accessionNumber: string;
  formType: string;
  fileNumber: string;
  url: string;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const company = searchParams.get("company") || "";

    // SEC EDGAR requires a User-Agent header
    const headers = {
      'User-Agent': 'Matrix CRM contact@matrix.com',
      'Accept': 'application/json',
    };

    // Fetch recent S-1 filings from SEC EDGAR
    // Using the RSS feed which is easier to parse
    const rssUrl = `https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&CIK=&type=S-1&company=${encodeURIComponent(company)}&dateb=&owner=exclude&start=0&count=100&output=atom`;

    const res = await fetch(rssUrl, {
      headers,
      next: { revalidate: 3600 } // Cache for 1 hour
    });

    if (!res.ok) {
      throw new Error(`SEC EDGAR error: ${res.status}`);
    }

    const xmlText = await res.text();

    // Parse the Atom feed
    const filings = parseAtomFeed(xmlText);

    return NextResponse.json(filings);
  } catch (error) {
    console.error("S-1 Filings Fetch Error:", error);
    return NextResponse.json({ error: "Failed to fetch S-1 filings" }, { status: 500 });
  }
}

function parseAtomFeed(xmlText: string): SECFiling[] {
  const filings: SECFiling[] = [];

  // Simple regex-based parsing (could use an XML parser library for production)
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  const entries = xmlText.match(entryRegex) || [];

  for (const entry of entries.slice(0, 50)) { // Limit to 50 most recent
    try {
      const titleMatch = entry.match(/<title>(.*?)<\/title>/);
      const updatedMatch = entry.match(/<updated>(.*?)<\/updated>/);
      const linkMatch = entry.match(/<link[^>]*href="([^"]*)"[^>]*>/);
      const summaryMatch = entry.match(/<summary[^>]*>([\s\S]*?)<\/summary>/);

      if (titleMatch && updatedMatch) {
        const title = titleMatch[1];
        const updated = updatedMatch[1];
        const link = linkMatch ? linkMatch[1] : '';
        const summary = summaryMatch ? summaryMatch[1].replace(/<[^>]*>/g, '').trim() : '';

        // Extract company name and form type from title
        // Title format is usually: "S-1 - Company Name (CIK) (Filer)"
        const titleParts = title.split(' - ');
        const formType = titleParts[0]?.trim() || 'S-1';
        const companyPart = titleParts[1] || title;

        // Extract CIK from company part
        const cikMatch = companyPart.match(/\((\d{10})\)/);
        const cik = cikMatch ? cikMatch[1] : '';

        // Extract company name (everything before the CIK)
        const companyName = companyPart.split('(')[0]?.trim() || companyPart;

        // Extract accession number from link
        const accessionMatch = link.match(/accession[_-]number=([0-9-]+)/i) ||
                              link.match(/\/([0-9-]+)\.txt/);
        const accessionNumber = accessionMatch ? accessionMatch[1] : '';

        // Format the filing date
        const filingDate = new Date(updated).toISOString().split('T')[0];

        filings.push({
          companyName,
          cik,
          filingDate,
          accessionNumber,
          formType,
          fileNumber: '', // Not available in atom feed
          url: link.startsWith('http') ? link : `https://www.sec.gov${link}`,
        });
      }
    } catch (e) {
      console.error('Error parsing entry:', e);
      continue;
    }
  }

  return filings;
}
