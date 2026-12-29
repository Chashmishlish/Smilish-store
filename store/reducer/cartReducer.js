import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  count: 0,
  products: []
};

export const cartReducer = createSlice({
  name: 'cartStore',
  initialState,
  reducers: {
    addIntoCart: (state, action) => {
      const payload = action.payload;
      const existingProduct = state.products.findIndex(
        product =>
          product.productId === payload.productId &&
          product.variantId === payload.variantId
      );

      if (existingProduct < 0) {
        const stockTracked = payload.stock !== null && payload.stock !== undefined
        const stock = Number(payload.stock)
        const nextProduct = { ...payload }
        if (stockTracked && Number.isFinite(stock) && stock >= 0) nextProduct.qty = Math.min(Number(payload.qty || 1), stock)
        if (nextProduct.qty > 0) state.products.push(nextProduct)
      } else {
        const current = state.products[existingProduct]
        const stockValue = current.stock ?? payload.stock
        const stock = Number(stockValue)
        const requested = current.qty + (payload.qty || 1)
        current.qty = stockValue !== null && stockValue !== undefined && Number.isFinite(stock) && stock >= 0 ? Math.min(requested, stock) : requested
      }
      state.count = state.products.length;
    },

    increaseQuantity: (state, action) => {
      const { productId, variantId } = action.payload;
      const existingProduct = state.products.findIndex(
        product => product.productId === productId && product.variantId === variantId
      );
      if (existingProduct >= 0) {
        const product = state.products[existingProduct]
        const stock = Number(product.stock)
        if (product.stock === null || product.stock === undefined || !Number.isFinite(stock) || stock < 0 || product.qty < stock) product.qty += 1
      }
    },

   decreaseQuantity: (state, action) => {
      const { productId, variantId } = action.payload;
      const existingProduct = state.products.findIndex(
        product => product.productId === productId && product.variantId === variantId
      );
      if (existingProduct >= 0 && state.products[existingProduct].qty > 1) {
        state.products[existingProduct].qty -= 1;
      }
    },

    // FIXED: duplicate hata diya, ab sahi removeFromCart hai
    removeFromCart: (state, action) => {
      const { productId, variantId } = action.payload;
      state.products = state.products.filter(
        product => !(product.productId === productId && product.variantId === variantId)
      );
      state.count = state.products.length;
    },

   clearCart: (state) => {
      state.products = [];
      state.count = 0;
    }
  }
});

export const {
  addIntoCart,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
  clearCart,
} = cartReducer.actions;

export default cartReducer.reducer;
  

// import { createSlice } from "@reduxjs/toolkit";

// const initialState = {
//     count: 0,
//     products: []
// };

// export const cartReducer = createSlice({
//     name: 'cartStore',
//     initialState,
//     reducers: {
//         addIntoCart: (state, action) => {
//             const payload = action.payload
//             const existingProduct = state.products.findIndex(
//                 product =>
//                     product.productId === payload.productId &&
//                     product.variantId === payload.variantId
//             )

//             if (existingProduct < 0) {
//                 state.products.push(payload)
//                 state.count = state.products.length
//             }
//         },
//         increaseQuantity: (state, action) => {
//             const { productId, variantId } = action.payload
//             const existingProduct = state.products.findIndex(
//                 product => product.productId === productId && product.variantId === variantId
//             )
//             if (existingProduct >= 0) {
//                 state.products[existingProduct].qty += 1
//             }
//         },

//         decreaseQuantity: (state, action) => {
//             const { productId, variantId } = action.payload
//             const existingProduct = state.products.findIndex(
//                 product => product.productId === productId && product.variantId === variantId
//             )
//             if (existingProduct >= 0) {
//   if (state.products[existingProduct].qty > 1) {
//     state.products[existingProduct].qty -= 1
//   }
// }
// },
// // removeFromCart: (state, action) => {
// //   const { productId, variantId } = action.payload;
// //   //  Keep only products that do NOT match the given productId and variantId
// //   state.products = state.products.filter(
// //     product => !(product.productId === productId && product.variantId === variantId)
// //   );

// //   state.count = state.products.length;
// // },
// removeFromCart: (state, action) => {
//   const { productId, variantId } = action.payload
//   state.products = state.products.filter((product) => product.productId !== productId && product.variantId !== variantId)
//   state.count = state.products.length
// },
// clearCart: (state, action) => {
//   state.products = []
//   state.count = 0
// }

//     }
// });

// export const {
//   addIntoCart,
//   increaseQuantity,
//   decreaseQuantity,
//   removeFromCart,
//   clearCart,
// } = cartReducer.actions

// export default cartReducer.reducer
