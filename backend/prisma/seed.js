const prisma = require("../config/db");

const categories = [
   {
    name: "Everyday",
    children: ["Backpacks", "Sling Bags", "Waist Bags", "Chest Bags"]
   },
    {
        name: "Work and Travel",
        children: ["Handbags", "Travel Bags", "Briefcases", "Man Bags", "Gym Bags"]
    },
    {
        name: "School and Kids",
        children: ["School Bags", "Lunch Bags", "Diaper Bags"]
    },
    {
        name: "Lifestyle",
        children: ["Ankara Sets", "Toiletry Bags"]
    }
];

async function main() {
    for (const category of categories) {
        const parent = await prisma.category.upsert({
            where: { name: category.name },
            update: {},
            create: { name: category.name }
        });

        for (const child of category.children) {
            await prisma.category.upsert({
                where: { name: child },
                update: { parentId: parent.id },
                create: {
                    name: child,
                    parentId: parent.id 
                }
            });
        }
    }
}
//runs the main() function handles erors and closes the db connection
main()
     .catch((error) => {
        console.error(error);
        process.exitCode = 1;
     })
     .finally(async () => {
        await prisma.$disconnect();
     });