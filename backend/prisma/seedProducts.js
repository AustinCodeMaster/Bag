const prisma = require("../config/db");

async function main() {
    const category = await prisma.category.findUnique({
        where: {
            name: "Backpacks"
        }
    });

    if (!category) {
        throw new Error("Backpacks category not found");
    }

    const product = await prisma.product.create({ //inserts a new product into MariaDB
        data: {
            name: "Classic Laptop Backpack",
            description: "A comfortable backpack for everyday use.",
            price: 3000,
            widthCm: 30,
            heightCm: 45,
            depthCm: 15,
            laptopFitInches: 15.6,
            categoryId: category.id, //links the product to the backpacks subcategory
            variants: {
                create: [
                    {
                        colour: "Black",
                        imageUrl: "https://example.com/black-backpack.jpg",
                        stock: 10
                    },
                    {
                        colour: "Blue",
                        imageUrl: "https://example.com/blue-backpack.jpg",
                        stock: 5
                    },
                    {
                        colour: "Brown",
                        imageUrl: "https://example.com/brown-backpack.jpg",
                        stock: 3
                    }
                ]
            }
        }
    });
}

main()
.catch((error) => {
    console.error(error);
    process.exitCode = 1;
})
.finally(async () => {
    await prisma.$disconnect();
})