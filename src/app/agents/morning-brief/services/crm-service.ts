
export interface Client {
    id: string;
    name: string;
    avatarUrl?: string; // Placeholder for now
    tags: string[];
    occupation: string;
    employer: string;
    family: {
        spouse?: string;
        children?: { name: string; age: number }[];
    };
    contact: {
        email: string;
        phone: string;
        address: string;
    };
    lastContactDate: string;
    nextMeetingDate?: string;
    aum: number;
    ytdReturn: number;
    riskProfile: 'Conservative' | 'Moderate' | 'Aggressive' | 'Growth';
}

export interface Interaction {
    id: string;
    date: string;
    type: 'Call' | 'Email' | 'Meeting' | 'Note';
    summary: string;
    sentiment: 'Positive' | 'Neutral' | 'Concerned';
}

export interface Account {
    id: string;
    name: string;
    type: 'Brokerage' | 'IRA' | 'Roth IRA' | 'Trust' | '529';
    balance: number;
    cash: number;
    dayChange: number;
    dayChangePercent: number;
    // Performance Metrics
    ytd: number;
    oneYear: number;
    qtd: number;
    mtd: number;
}

// MOCK DATA

const MOCK_CLIENTS: Client[] = [
    {
        id: '1',
        name: 'Robert & Sarah Jenkins',
        tags: ['High Net Worth', 'Business Owner', 'Golf'],
        occupation: 'CEO / Retired',
        employer: 'Jenkins Logistics / N/A',
        family: {
            spouse: 'Sarah',
            children: [{ name: 'Michael', age: 24 }, { name: 'Emma', age: 19 }]
        },
        contact: {
            email: 'rjenkins@example.com',
            phone: '(555) 123-4567',
            address: '123 Pine Valley Dr, Greenwich, CT'
        },
        lastContactDate: '2025-12-15',
        nextMeetingDate: '2026-01-10', // Tomorrow
        aum: 5250000,
        ytdReturn: 8.5,
        riskProfile: 'Growth'
    },
    {
        id: '2',
        name: 'Dr. Emily Chen',
        tags: ['Medical Professional', 'Accumulator'],
        occupation: 'Neurosurgeon',
        employer: 'City General Hospital',
        family: {
            spouse: 'David',
            children: [{ name: 'Leo', age: 5 }]
        },
        contact: {
            email: 'echen@example.com',
            phone: '(555) 987-6543',
            address: '4500 West End Ave, Nashville, TN'
        },
        lastContactDate: '2026-01-05',
        aum: 1800000,
        ytdReturn: 6.2,
        riskProfile: 'Aggressive'
    },
    {
        id: '3',
        name: 'William "Bill" O\'Connell',
        tags: ['Retiree', 'Income Focus'],
        occupation: 'Retired',
        employer: 'Former VP at Ford',
        family: {
            spouse: 'Margaret (Deceased)',
            children: [{ name: 'Patrick', age: 45 }, { name: 'Sean', age: 42 }]
        },
        contact: {
            email: 'bill.oc@example.com',
            phone: '(555) 555-0199',
            address: '88 Ocean Blvd, Palm Beach, FL'
        },
        lastContactDate: '2025-11-20',
        aum: 3100000,
        ytdReturn: 4.1,
        riskProfile: 'Conservative'
    },
    {
        id: '4',
        name: 'Marcus Reynolds',
        tags: ['Tech Professional', 'Accumulator', 'Crypto'],
        occupation: 'Software Architect',
        employer: 'CloudScale Inc',
        family: {
            spouse: 'Single',
            children: []
        },
        contact: {
            email: 'marcus.reynolds@example.com',
            phone: '(555) 321-4567',
            address: '42 Tech Plaza, San Francisco, CA'
        },
        lastContactDate: '2025-12-28',
        aum: 850000,
        ytdReturn: 18.5,
        riskProfile: 'Aggressive'
    },
    {
        id: '5',
        name: 'Elena & Carlos Rodriguez',
        tags: ['Business Owner', 'High Net Worth', 'Philanthropist'],
        occupation: 'Owner',
        employer: 'Rodriguez Construction',
        family: {
            spouse: 'Carlos',
            children: [{ name: 'Sofia', age: 28 }, { name: 'Mateo', age: 25 }]
        },
        contact: {
            email: 'elena@rodconstruct.com',
            phone: '(555) 789-0123',
            address: '777 Lake Shore Dr, Chicago, IL'
        },
        lastContactDate: '2026-01-08',
        aum: 7200000,
        ytdReturn: 5.8,
        riskProfile: 'Moderate'
    }
];

const MOCK_INTERACTIONS: Record<string, Interaction[]> = {
    '1': [
        { id: '101', date: '2025-12-15', type: 'Call', summary: 'Discussed end-of-year tax loss harvesting. Agreed to sell unrealized losses in the joint account.', sentiment: 'Positive' },
        { id: '102', date: '2025-11-10', type: 'Email', summary: 'Sent details about the new private equity fund. Robert expressed interest but wants to review liquidity terms.', sentiment: 'Neutral' },
        { id: '103', date: '2025-09-05', type: 'Meeting', summary: 'Annual review. Performance is good, but Sarah is concerned about inflation impacting their retirement spend.', sentiment: 'Concerned' }
    ],
    '2': [
        { id: '201', date: '2026-01-05', type: 'Email', summary: 'Asked about increasing monthly contributions to the 529 plan for Leo.', sentiment: 'Positive' },
        { id: '202', date: '2025-12-01', type: 'Call', summary: 'Brief catch-up. She is working long hours, asked for a summary of accounts to be emailed.', sentiment: 'Neutral' }
    ],
    '3': [
        { id: '301', date: '2025-11-20', type: 'Call', summary: 'Bill called about the dividend check not arriving. Confirmed it was mailed on the 15th.', sentiment: 'Concerned' },
        { id: '302', date: '2025-10-14', type: 'Meeting', summary: 'Lunch meeting. Discussed estate planning changes. He wants to set up a trust for the grandkids.', sentiment: 'Positive' }
    ],
    '4': [
        { id: '401', date: '2025-12-28', type: 'Email', summary: 'Sent article about tax implications of exercising ISOs. He wants to discuss a diversification strategy next month.', sentiment: 'Neutral' },
        { id: '402', date: '2025-11-15', type: 'Call', summary: 'Called to withdraw $50k for a condo down payment. Executed same day.', sentiment: 'Positive' }
    ],
    '5': [
        { id: '501', date: '2026-01-08', type: 'Meeting', summary: 'Quarterly review. Main focus was on succession planning for the business. They want to start gifting shares to Sofia.', sentiment: 'Concerned' },
        { id: '502', date: '2025-12-20', type: 'Email', summary: 'Requested info on setting up a donor-advised fund for year-end charitable giving.', sentiment: 'Positive' }
    ]
};

const MOCK_ACCOUNTS: Record<string, Account[]> = {
    '1': [
        { id: 'A1', name: 'Jenkins Joint Trust', type: 'Trust', balance: 3500000, cash: 150000, dayChange: 12500, dayChangePercent: 0.36, ytd: 8.5, oneYear: 12.4, qtd: 2.1, mtd: 0.8 },
        { id: 'A2', name: 'Robert IRA', type: 'IRA', balance: 1200000, cash: 25000, dayChange: 4100, dayChangePercent: 0.34, ytd: 7.2, oneYear: 10.1, qtd: 1.8, mtd: 0.5 },
        { id: 'A3', name: 'Sarah Roth IRA', type: 'Roth IRA', balance: 550000, cash: 10000, dayChange: 1900, dayChangePercent: 0.35, ytd: 9.1, oneYear: 14.2, qtd: 2.4, mtd: 1.1 }
    ],
    '2': [
        { id: 'B1', name: 'Emily Chen Individual', type: 'Brokerage', balance: 1200000, cash: 50000, dayChange: -5000, dayChangePercent: -0.42, ytd: 6.2, oneYear: 8.5, qtd: 1.2, mtd: -0.3 },
        { id: 'B2', name: 'Leo 529 Plan', type: '529', balance: 150000, cash: 2000, dayChange: 400, dayChangePercent: 0.27, ytd: 4.5, oneYear: 6.1, qtd: 1.1, mtd: 0.2 },
        { id: 'B3', name: 'Emily 401k Rollover', type: 'IRA', balance: 450000, cash: 5000, dayChange: -1200, dayChangePercent: -0.27, ytd: 5.8, oneYear: 7.9, qtd: 1.5, mtd: 0.1 }
    ],
    '3': [
        { id: 'C1', name: 'William O\'Connell Rev Trust', type: 'Trust', balance: 2800000, cash: 300000, dayChange: 2100, dayChangePercent: 0.08, ytd: 4.1, oneYear: 5.2, qtd: 1.0, mtd: 0.3 },
        { id: 'C2', name: 'Bill IRA', type: 'IRA', balance: 300000, cash: 15000, dayChange: 500, dayChangePercent: 0.17, ytd: 3.8, oneYear: 4.8, qtd: 0.9, mtd: 0.2 }
    ],
    '4': [
        { id: 'D1', name: 'Marcus Brokerage', type: 'Brokerage', balance: 450000, cash: 2000, dayChange: 6500, dayChangePercent: 1.45, ytd: 18.5, oneYear: 24.2, qtd: 5.5, mtd: 2.1 },
        { id: 'D2', name: 'Marcus Roth 401k', type: 'Roth IRA', balance: 320000, cash: 0, dayChange: 3800, dayChangePercent: 1.20, ytd: 15.2, oneYear: 20.1, qtd: 4.8, mtd: 1.8 },
        { id: 'D3', name: 'Coinbase Custody', type: 'Brokerage', balance: 80000, cash: 500, dayChange: -1200, dayChangePercent: -1.50, ytd: 45.0, oneYear: 85.0, qtd: -5.0, mtd: -2.5 }
    ],
    '5': [
        { id: 'E1', name: 'Rodriguez Family Trust', type: 'Trust', balance: 4200000, cash: 120000, dayChange: 15000, dayChangePercent: 0.36, ytd: 5.8, oneYear: 7.5, qtd: 1.4, mtd: 0.4 },
        { id: 'E2', name: 'Rodriguez Construction 401k', type: 'IRA', balance: 2500000, cash: 85000, dayChange: 8000, dayChangePercent: 0.32, ytd: 6.1, oneYear: 8.2, qtd: 1.6, mtd: 0.5 },
        { id: 'E3', name: 'Sofia 529', type: '529', balance: 250000, cash: 5000, dayChange: 900, dayChangePercent: 0.36, ytd: 4.2, oneYear: 5.5, qtd: 1.1, mtd: 0.3 },
        { id: 'E4', name: 'Mateo 529', type: '529', balance: 250000, cash: 5000, dayChange: 900, dayChangePercent: 0.36, ytd: 4.2, oneYear: 5.5, qtd: 1.1, mtd: 0.3 }
    ]
};

// SERVICE METHODS

export async function searchClients(query: string): Promise<Client[]> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 300));

    if (!query) return MOCK_CLIENTS;

    const lowerQuery = query.toLowerCase();
    return MOCK_CLIENTS.filter(client =>
        client.name.toLowerCase().includes(lowerQuery) ||
        client.occupation.toLowerCase().includes(lowerQuery) ||
        client.employer.toLowerCase().includes(lowerQuery)
    );
}

export async function getClientDetails(id: string): Promise<Client | undefined> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return MOCK_CLIENTS.find(c => c.id === id);
}

export async function getClientInteractions(id: string): Promise<Interaction[]> {
    await new Promise(resolve => setTimeout(resolve, 400));
    return MOCK_INTERACTIONS[id] || [];
}

export async function getClientAccounts(id: string): Promise<Account[]> {
    await new Promise(resolve => setTimeout(resolve, 400));
    return MOCK_ACCOUNTS[id] || [];
}
