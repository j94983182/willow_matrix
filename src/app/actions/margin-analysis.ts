
import { faker } from '@faker-js/faker';

export type MarginStatus = 'Safe' | 'Warning' | 'Call' | 'House Call';

export interface Position {
    symbol: string;
    description: string;
    marketValue: number;
    price: number;
    quantity: number;
    assetClass: 'Equity' | 'Fixed Income' | 'Cash' | 'Option' | 'Mutual Fund';
    liquidityScore: number; // 1-10, 10 being highly liquid (e.g., AAPL), 1 being illiquid
    unrealizedGL: number;
    ytdPerformance: number; // Percentage (e.g., 0.15 for 15%)
}

export interface MarginAccount {
    id: string;
    accountNumber: string; // "XYZ" + 6 digits (Managed) or "ABC" + 6 digits (Non-Managed)
    isManaged: boolean;
    accountName: string;
    clientName: string;
    totalEquity: number;
    marginBalance: number; // Negative means debit balance (loan)
    maintenanceRequirement: number; // Verification amount needed
    excessLiquidity: number; // Current Cushion
    status: MarginStatus;
    advisoryFeeDue: number; // Estimated next quarterly fee
    positions: Position[];
    activity: Transaction[];
}

export interface Transaction {
    id: string;
    date: Date;
    description: string;
    amount: number;
    type: 'Buy' | 'Sell' | 'Deposit' | 'Withdrawal' | 'Fee' | 'Dividend' | 'Journal';
}

export interface MarginDiagnosis {
    accountId: string;
    status: MarginStatus;
    deficitAmount: number;
    projectedFeeShortfall: number;
    recommendedActions: CureAction[];
}

export interface CureAction {
    id: string;
    type: 'Sell' | 'Deposit';
    description: string;
    amount: number;
    reason: string;
    impact: 'High' | 'Medium' | 'Low'; // Impact on portolio (e.g. selling core holding = High impact)
}

/**
 * Mocks fetching margin accounts for the agent
 */
export async function getMarginAccounts(): Promise<MarginAccount[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    return [
        generateMockAccount('Warning', 2000),
        generateMockAccount('Call', -15000),
        generateMockAccount('House Call', -5000),
        generateMockAccount('Safe', 45000),
        generateMockAccount('Warning', 800),
        generateMockAccount('Safe', 125000)
    ];
}

/**
 * Main Logic: Diagnoses a specific account and generates a plan
 */
export async function diagnoseAccount(account: MarginAccount): Promise<MarginDiagnosis> {
    const deficit = account.excessLiquidity < 0 ? Math.abs(account.excessLiquidity) : 0;

    // Check if they have enough cash/margin for the fee
    // If Excess Liquidity is < Fee Due, they might go into debit/call when fee hits
    const projectedFeeShortfall = (account.excessLiquidity - account.advisoryFeeDue) < 0
        ? Math.abs(account.excessLiquidity - account.advisoryFeeDue)
        : 0;

    const recommendations: CureAction[] = [];

    if (deficit > 0 || projectedFeeShortfall > 0) {
        const targetAmount = Math.max(deficit, projectedFeeShortfall);

        // 1. Look for Cash Equivalents first (Money Market)
        const moneyMarkets = account.positions.filter(p => p.assetClass === 'Cash' || p.description.includes('Money Market'));
        let amountCovered = 0;

        for (const mm of moneyMarkets) {
            if (amountCovered >= targetAmount) break;
            const sellAmt = Math.min(mm.marketValue, targetAmount - amountCovered);
            recommendations.push({
                id: faker.string.uuid(),
                type: 'Sell',
                description: `Sell ${mm.description}`,
                amount: sellAmt,
                reason: 'Liquidation of cash equivalents is the least disruptive path.',
                impact: 'Low'
            });
            amountCovered += sellAmt;
        }

        // 2. If still needed, look for highly liquid equities with minimal tax impact (simplified logic here)
        if (amountCovered < targetAmount) {
            const equities = account.positions
                .filter(p => p.assetClass === 'Equity')
                .sort((a, b) => b.liquidityScore - a.liquidityScore); // Best liquidity first

            for (const eq of equities) {
                if (amountCovered >= targetAmount) break;
                const remainingNeed = targetAmount - amountCovered;
                // Don't sell more than the position
                const sellAmt = Math.min(eq.marketValue, remainingNeed);

                recommendations.push({
                    id: faker.string.uuid(),
                    type: 'Sell',
                    description: `Sell ${Math.floor(sellAmt / (eq.marketValue / eq.quantity))} shares of ${eq.symbol}`,
                    amount: sellAmt,
                    reason: `Highly liquid position. ${eq.unrealizedGL > 0 ? 'Realizes gain.' : 'Realizes loss.'}`,
                    impact: 'Medium'
                });
                amountCovered += sellAmt;
            }
        }
    }

    return {
        accountId: account.id,
        status: account.status,
        deficitAmount: deficit,
        projectedFeeShortfall,
        recommendedActions: recommendations
    };
}

// --- Helper to Generate Fake Data ---

function generateMockAccount(status: MarginStatus, excessOverride?: number): MarginAccount {
    const totalEquity = faker.number.int({ min: 100000, max: 2000000 });
    // If call, excess is negative
    let excess = excessOverride !== undefined ? excessOverride : faker.number.int({ min: 10000, max: 500000 });
    if (status === 'Call') excess = -1 * faker.number.int({ min: 5000, max: 25000 });
    if (status === 'House Call') excess = -1 * faker.number.int({ min: 1000, max: 10000 });
    if (status === 'Warning') excess = faker.number.int({ min: 0, max: 2000 }); // Low positive

    const isManaged = Math.random() > 0.5;
    const prefix = isManaged ? 'XYZ' : 'ABC';
    const accountNumber = `${prefix}${faker.string.numeric(6)}`;

    return {
        id: faker.string.uuid(),
        accountNumber,
        isManaged,
        accountName: status === 'Warning' ? 'Sawayn Family Trust' : `${faker.person.lastName()} Family Trust`,
        clientName: faker.person.fullName(),
        totalEquity,
        marginBalance: -1 * faker.number.int({ min: 0, max: totalEquity * 0.4 }),
        maintenanceRequirement: totalEquity * 0.3,
        excessLiquidity: excess,
        status,
        advisoryFeeDue: totalEquity * 0.01 / 12, // 1% annual, monthly
        positions: generateMockPositions(totalEquity),
        activity: generateMockActivity()
    };
}

function generateMockActivity(): Transaction[] {
    const activities: Transaction[] = [];
    // Generate 15-25 random transactions
    const count = faker.number.int({ min: 15, max: 25 });

    for (let i = 0; i < count; i++) {
        const type = faker.helpers.arrayElement(['Buy', 'Sell', 'Withdrawal', 'Fee', 'Dividend'] as const);
        let description = '';
        let amount = 0;
        let displayType = ''; // To match the specific wording in the screenshot (e.g. "ASSET BASED FEE")

        switch (type) {
            case 'Buy':
                const symBuy = faker.helpers.arrayElement(['AAPL', 'MSFT', 'NVDA', 'AMZN']);
                const qtyBuy = faker.number.int({ min: 10, max: 100 });
                const priceBuy = faker.number.float({ min: 100, max: 300 });
                description = `${symBuy} COM DISCRETION EXERCISED AVERAGE UNIT PRICE TRANSACTION`;
                amount = -1 * qtyBuy * priceBuy;
                displayType = `Buy ${qtyBuy.toFixed(5)} share(s) of ${symBuy} at ${priceBuy.toFixed(4)}`;
                break;
            case 'Sell':
                const symSell = faker.helpers.arrayElement(['TSLA', 'GOOGL', 'META', 'IPPXX']);
                const qtySell = faker.number.int({ min: 10, max: 1000 });
                const priceSell = symSell === 'IPPXX' ? 1.00 : faker.number.float({ min: 100, max: 300 });
                // Special case for Money Market sell
                if (symSell === 'IPPXX') {
                    description = `INVESCO PREMIER MONEY PORTFOLIO INSTITUTIONAL CLASS - FRACTIONAL SHARE LIQUIDATION`;
                } else {
                    description = `${symSell} COM DISCRETION EXERCISED AVERAGE UNIT PRICE TRANSACTION`;
                }
                amount = qtySell * priceSell;
                displayType = `Sell -${qtySell.toFixed(5)} share(s) of ${symSell} at ${priceSell.toFixed(4)}`;
                break;
            case 'Withdrawal':
                description = 'DREYFUS INSURED DEPOSITS S MMF DIDS FDIC DIDS';
                amount = 140.00; // Hardcode to ensure we see positive "Withdrawal" from sweep matching screenshot
                displayType = 'FDIC INSURED BANK WITHDRAWAL';
                break;
            case 'Fee':
                description = `Advisory Fee Periodic Fee For: M1-${new Date().getFullYear()} Total Asset Value $${faker.finance.amount({ min: 100000, max: 500000 })} For Account`;
                amount = -140.00; // Matching the sweep withdrawal above
                displayType = 'ASSET BASED FEE';
                break;
            case 'Dividend':
                description = `DIVIDEND PAYMENT - ${faker.helpers.arrayElement(['JNJ', 'KO', 'PG'])} ORDINARY SHARES`;
                amount = faker.number.float({ min: 50, max: 500 });
                displayType = 'CASH DIVIDEND';
                break;
        }

        activities.push({
            id: faker.string.uuid(),
            date: faker.date.recent({ days: 60 }),
            description,
            amount,
            type: displayType as any // Casting to any to keep the UI simple or update the type definition
        });
    }

    // Sort logic (descending date) needs to happen, but mocking randomly is fine
    return activities.sort((a, b) => b.date.getTime() - a.date.getTime());
}

function generateMockPositions(totalValue: number): Position[] {
    const positions: Position[] = [];
    let currentVal = 0;
    const usedSymbols = new Set<string>();
    // Always add SPAXX but track it
    usedSymbols.add('SPAXX');

    // Add some cash/MM
    const cashVal = totalValue * 0.05;
    positions.push({
        symbol: 'SPAXX',
        description: 'Fidelity Government Money Market',
        marketValue: cashVal,
        price: 1.00,
        quantity: cashVal,
        assetClass: 'Cash',
        liquidityScore: 10,
        unrealizedGL: 0,
        ytdPerformance: 0.045 // 4.5%
    });
    currentVal += cashVal;

    const availableSymbols = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'JNJ', 'PG', 'KO', 'T', 'VZ', 'DIS', 'NFLX', 'PEP'];

    while (currentVal < totalValue * 1.2 && usedSymbols.size < availableSymbols.length + 1) {
        // Filter out already used symbols
        const pool = availableSymbols.filter(s => !usedSymbols.has(s));
        if (pool.length === 0) break;

        const symbol = faker.helpers.arrayElement(pool);
        usedSymbols.add(symbol);

        const isTech = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'NFLX'].includes(symbol);

        // Scale position size to be 5-15% of total value to ensure we fill the bucket
        const pctOfAccount = faker.number.float({ min: 0.05, max: 0.15 });
        const val = totalValue * pctOfAccount;

        const price = faker.number.float({ min: 10, max: 1000, fractionDigits: 2 });
        const quantity = Math.floor(val / price);
        const adjustedVal = quantity * price;

        positions.push({
            symbol,
            description: `${symbol} Corp`,
            marketValue: adjustedVal,
            price,
            quantity,
            assetClass: 'Equity',
            liquidityScore: isTech ? 9 : 7,
            unrealizedGL: faker.number.int({ min: -5000, max: 10000 }),
            ytdPerformance: faker.number.float({ min: -0.3, max: 0.4, fractionDigits: 4 })
        });
        currentVal += adjustedVal;
    }

    return positions;
}
