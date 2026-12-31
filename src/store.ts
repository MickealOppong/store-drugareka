import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { useDispatch, useSelector, useStore } from "react-redux";
import { authApi } from "./features/api/authApi";
import userSlice from "./features/slice/userSlice";
import utilSlice from "./features/slice/utilSlice";

import { adminApi } from "./features/api/adminApi";
import { analyticsApi } from "./features/api/analyticsApi";
import { cartApi } from "./features/api/cartApi";
import { checkoutApi } from "./features/api/checkoutApi";
import { invoiceApi } from "./features/api/InvoiceApi";
import { itemApi } from "./features/api/itemApi";
import { sellerApi } from "./features/api/sellerApi";
import { storeApi } from "./features/api/storeApi";
import { transApi } from "./features/api/transApi";
import { userApi } from "./features/api/userApi";
import cartSlice from "./features/slice/cartSlice";
import sidebarSlice from "./features/slice/sidebarSlice";

export const store = configureStore({
  reducer: {
    userSlice: userSlice,
    sidebarSlice: sidebarSlice,
    cartSlice: cartSlice,
    utilSlice: utilSlice,
    [authApi.reducerPath]: authApi.reducer,
    [adminApi.reducerPath]: adminApi.reducer,
    [sellerApi.reducerPath]: sellerApi.reducer,
    [checkoutApi.reducerPath]: checkoutApi.reducer,
    [itemApi.reducerPath]: itemApi.reducer,
    [cartApi.reducerPath]: cartApi.reducer,
    [storeApi.reducerPath]: storeApi.reducer,
    [transApi.reducerPath]: transApi.reducer,
    [userApi.reducerPath]: userApi.reducer,
    [invoiceApi.reducerPath]: invoiceApi.reducer,
    [analyticsApi.reducerPath]: analyticsApi.reducer,
  },
  middleware: (getDefaultMiddleware) => {
    return getDefaultMiddleware({
      immutableCheck: false,
      serializableCheck: false,
    }).concat([
      authApi.middleware,
      checkoutApi.middleware,
      transApi.middleware,
      userApi.middleware,
      storeApi.middleware,
      itemApi.middleware,
      cartApi.middleware,
      sellerApi.middleware,
      adminApi.middleware,
      invoiceApi.middleware,
      analyticsApi.middleware
    ]);
  },

});

setupListeners(store.dispatch);

// Get the type of our store variable
export type AppStore = typeof store;
// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<AppStore["getState"]>;
// Inferred type: {posts: PostsState, comments: CommentsState, users: UsersState}
export type AppDispatch = AppStore["dispatch"];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppStore = useStore.withTypes<AppStore>();
