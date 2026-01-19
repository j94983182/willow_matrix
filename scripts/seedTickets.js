
const { PrismaClient } = require('@prisma/client');
const { faker } = require('@faker-js/faker');
const dotenv = require('dotenv');

dotenv.config({ path: '.env.local' });
dotenv.config(); // fallback

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding Tickets...');

    // Clear existing tickets
    await prisma.activity.deleteMany({});
    await prisma.transferHistory.deleteMany({});
    await prisma.ticket.deleteMany({});

    const tickets = [];

    for (let i = 0; i < 20; i++) {
        const status = faker.helpers.arrayElement(['Open', 'Closed', 'In Progress', 'Action Required']);
        const priority = faker.helpers.arrayElement(['Low', 'Medium', 'High']);
        const team = faker.helpers.arrayElement(['Advisory', 'Brokerage', 'Compliance', 'Operations']);

        // Create Ticket
        const ticket = await prisma.ticket.create({
            data: {
                title: faker.hacker.phrase(),
                description: faker.lorem.paragraph(),
                status,
                priority,
                clientName: faker.person.fullName(),
                accountNumber: faker.finance.accountNumber(),
                household: faker.finance.accountName(),
                assignedTeam: team,
                owner: faker.person.fullName(),
                creator: 'System Seed',
                activityLog: {
                    create: [
                        {
                            author: 'System',
                            message: 'Ticket created via seed script',
                            type: 'system',
                        },
                        {
                            author: faker.person.fullName(),
                            message: faker.lorem.sentence(),
                            type: 'note',
                        }
                    ]
                }
            }
        });
        console.log(`Created ticket: ${ticket.title}`);
    }

    console.log('Seeding Tickets Complete.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
