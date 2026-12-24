const CONFIG = {
    brand: "CubeStep",

    // Включаем только после проверки оплаты и выдачи файла
    salesEnabled: false,

    contacts: {
        email: "",
        youtube: ""
    },

    products: {
        cube: {
            name: "Кубик Рубика 3×3",
            price: 119,
            available: true,
            paymentUrl: ""
        },

        megaminx: {
            name: "Мегаминкс",
            price: 199,
            available: false,
            paymentUrl: ""
        },

        bundle: {
            name: "CubeStep Complete",
            price: 249,
            available: false,
            paymentUrl: ""
        }
    }
};