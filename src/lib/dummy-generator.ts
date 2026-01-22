
export const CLIENT_NAMES = [
    "James Smith", "Maria Garcia", "Robert Johnson", "Lisa Davis",
    "Michael Brown", "Jennifer Wilson", "William Moore", "Elizabeth Taylor",
    "David Anderson", "Sarah Thomas", "Richard Jackson", "Karen White",
    "Joseph Harris", "Nancy Martin", "Thomas Thompson", "Margaret Garcia",
    "Charles Martinez", "Sandra Robinson", "Daniel Clark", "Ashley Rodriguez"
];

export const getConsistentIndex = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
};

export const generateClients = (firm: any) => {
    const seed = getConsistentIndex(firm.name || "default");

    return [0, 1].map((offset) => {
        const nameIndex = (seed + offset) % CLIENT_NAMES.length;
        const fullName = CLIENT_NAMES[nameIndex];
        const [firstName, lastName] = fullName.split(" ");
        const domain = firm.email && firm.email.includes("@") ? firm.email.split("@")[1] : "gmail.com";

        // Generate deterministic phone
        let phoneBase = "555-000";
        if (firm.phone && firm.phone.length > 4) {
            phoneBase = firm.phone.slice(0, -4);
        }
        const phoneSuffix = 1000 + nameIndex;

        return {
            name: fullName,
            phone: `${phoneBase}${phoneSuffix}`,
            email: `${lastName.toLowerCase()}@${domain}`,
            loginId: `XYZ${firstName[0]}${lastName.slice(0, 3)}`.toUpperCase(),
            pin: 1000 + (nameIndex * 7) % 9000,
            role: offset === 0 ? "Financial Advisor" : "Client Associate", // First is Advisor, second is Associate
            isAdvisor: offset === 0
        };
    });
};
