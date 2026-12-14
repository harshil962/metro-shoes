
const apiUrl = "https://dummyjson.com/products";

async function getProducts() {
    try {
        const response = await fetch(apiUrl);
        const data = await response.json();
        const products = data.products;

        const container = document.querySelector("#api-products");
        if (!container) return;

        container.innerHTML = "";

        products.forEach((product) => {
            const card = document.createElement("div");
            card.classList.add("product-card");

            const image = document.createElement("img");
            image.src = product.thumbnail;
            image.alt = product.title;
            image.width = 150;

            const title = document.createElement("h3");
            title.textContent = product.title;

            const price = document.createElement("p");
            price.textContent = `$${product.price}`;

            card.appendChild(image);
            card.appendChild(title);
            card.appendChild(price);

            container.appendChild(card);
        });
    } catch (error) {
        console.error("API Practice Error:", error);
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", getProducts);
} else {
    getProducts();
}
