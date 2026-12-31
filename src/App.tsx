import { createBrowserRouter, RouterProvider } from "react-router-dom";

import {
  AccountLayout,
  AdminDashboard,
  Analytics,
  CartPage,
  Categories,
  CheckoutForm,
  Dashboard,
  DeliveryConfirmation,
  ErrorPage,
  Help,
  Login,
  PaymentConfirmation,
  Register,
  ResetPassword,
  SellerListingUpdate,
  SellerPayout,
  SellWithUs,
  SharedLayout,
  Shipment,
  Shop,
  StripeOnboardingRefresh,
  TermsAndConditions,
  UserInvoiceView,
  UserProfile,
  WishList
} from "./pages/index";

import {
  AddBrand,
  AddCategory,
  AddComplaintForm,
  AddCondition,
  AddListing,
  AddUser,
  BrandView,
  CategoryView,
  ConditionView,
  EditBrand,
  EditCategory,
  EditListing,
  OrderDetails,
  ProductDetails,
  ProductView,
  ProtectedRoute,
  ShipmentPriceManager,
  ShipmentPriceView,
  UserProductView,
  UserView,
  VersionChecker
} from "./components";
import AdminOrderView from "./pages/AdminOrderView";
import ContactForm from "./pages/ContactForm";
import Orders from "./pages/Orders";
import { store } from "./store";

import EditCondition from "./components/EditCondition";
import PayUAmlOnboarding from "./components/PayUAmlOnbaording";
import AdminPayout from "./pages/AdminPayouts";
import ConfirmShipment from "./pages/ConfirmShipment";
import { loader as landingLoader } from "./pages/Landing";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import ReturnConfirmation from "./pages/ReturnConfirmation";
import StripeReturnKYCHandler from "./pages/StripeReturnKYCHandler";

import { loader as accountLoader } from './../src/pages/AccountLayout';
import AdminAddListing from "./components/AdminAddListing";
import AnalyticsTracker from "./components/AnalyticsTracker";
import EditListingWithToken from "./components/EditListingWithToken";
import EditShipmentPrice from "./components/EditShipmentPrice";
import AdminShipments from "./pages/AdminShipments";
import Complaints from "./pages/Complaints";
import InvoiceView from "./pages/InvoiceView";
import ListingConfirmation from "./pages/LisntingConfirmation";
import MarkAsSoldConfirmation from "./pages/MarkAsSoldConfirmation";
import Sellers from "./pages/Sellers";

function App() {
  const router = createBrowserRouter([
    {
      path: "/",
      element: (
        <>
          <AnalyticsTracker />
          <SharedLayout />
        </>
      ),
      errorElement: <ErrorPage />,
      children: [
        {
          index: true,
          element: <Shop />,
          loader: landingLoader(store),
        },
        {
          path: "shop",
          element: <Shop />,
        },
        {
          path: "sell",
          element: <SellWithUs />,
        },
        {
          path: "shop/listing/:slug",
          element: <ProductDetails />,
        },
        {
          path: "shop/categories",
          element: <Categories />,
        },
        {
          path: "category/:slug",
          element: <Categories />,
        },
        {
          path: 'checkout/success',
          element: <PaymentConfirmation />
        },
        {
          path: '/delivery/confirm-receipt',
          element: <DeliveryConfirmation />
        },
        {
          path: '/return/confirm-receipt',
          element: <ReturnConfirmation />
        },
        {
          path: "/login",
          element: <Login />,
        },
        {
          path: "/contact",
          element: <ContactForm />,
        },
        {
          path: "/seller/shipment/create",
          element: <ConfirmShipment />,
        },
        {
          path: "/sold",
          element: <MarkAsSoldConfirmation />,
        },
        {
          path: "/confirm",
          element: <ListingConfirmation />,
        },

        {
          path: "/seller/stripe/return",
          element: <StripeReturnKYCHandler />,
        },
        {
          path: "/register",
          element: <Register />,
        },
        {
          path: "/help",
          element: <Help />,
        },

        {
          path: "cart",
          element: (
            <ProtectedRoute>
              <CartPage />
            </ProtectedRoute>
          ),
        },
        {
          path: "checkout",
          element: (
            <ProtectedRoute>
              <CheckoutForm />
            </ProtectedRoute>
          ),
        },
        {
          path: "return",
          element: (
            <ProtectedRoute>
              <PaymentConfirmation />
            </ProtectedRoute>
          ),
        },
      ],
    },
    {
      path: "/account",
      element: (
        <ProtectedRoute>
          <AccountLayout />
        </ProtectedRoute>
      ),
      loader: accountLoader(store),
      children: [
        {
          path: "user",
          element: <Dashboard />,
        },
        {
          path: "listings/me",
          element: <UserProductView />,
        },
        {
          path: "/account/payments/onboarding",
          element: <PayUAmlOnboarding />,
        },
        {
          path: "/account/invoice",
          element: <UserInvoiceView />,
        },
        {
          path: "wishlist",
          element: <WishList />,
        },

        {
          path: "me",
          element: <UserProfile />,
        },
        {
          path: "listings/new",
          element: <AddListing />,
        },
        {
          path: "complaints/new/:id",
          element: <AddComplaintForm />,
        },
        {
          path: "listings/:listingId/edit",
          element: <EditListing />,
        },
        {
          path: "orders",
          element: <Orders />,
        },
        {
          path: "orders/:id/details",
          element: <OrderDetails />,
        },
        {
          path: "shipments",
          element: <Shipment />,
        },
        {
          path: "payouts",
          element: <SellerPayout />,
        },
        {
          path: "admin/shipments",
          element: <AdminShipments />,
        },
        {
          path: "admin/listings",
          element: <ProductView />,
        },
        {
          path: "admin/listings/vip",
          element: <AdminAddListing />,
        },
        {
          path: "admin/listings/:listingId/edit",
          element: <EditListing />,
        },
        {
          path: "admin/payouts",
          element: <AdminPayout />,
        },
        {
          path: "admin/users",
          element: <UserView />,
        },
        {
          path: "admin/analytics",
          element: <Analytics />,
        },
        {
          path: "admin/reports",
          element: <Complaints />,
        },
        {
          path: "admin/user/new",
          element: <AddUser />,
        },

        {
          path: "admin/brands",
          element: <BrandView />,
        },
        {
          path: "admin/sellers",
          element: <Sellers />,
        },
        {

          path: "admin/brand/new",
          element: <AddBrand />,
        },
        {
          path: "admin/orders",
          element: <AdminOrderView />,
        },
        {
          path: "admin",
          element: <AdminDashboard />,
        },
        {
          path: "admin/categories",
          element: <CategoryView />,
        },
        {
          path: "admin/conditions",
          element: <ConditionView />,
        },
        {
          path: "admin/courier",
          element: <ShipmentPriceView />,
        },
        {
          path: "admin/courier/:id/edit",
          element: <EditShipmentPrice />,
        },
        {
          path: "admin/courier/new",
          element: <ShipmentPriceManager />,
        },
        {
          path: "admin/invoice",
          element: <InvoiceView />,
        },
        {
          path: "admin/condition/new",
          element: <AddCondition />,
        },
        {
          path: "admin/condition/:id/edit",
          element: <EditCondition />,
        },
        {
          path: "admin/categories/new",
          element: <AddCategory />,
        },
        {
          path: "admin/categories/:id/edit",
          element: <EditCategory />,
        },
        {
          path: "admin/brand/:id/edit",
          element: <EditBrand />,
        },

      ],

    },
    {
      path: "/update-listing",
      element: <SellerListingUpdate />,
    },
    {
      path: "update-listing/:listingId/edit",
      element: <EditListingWithToken />,
    },
    {
      path: "/terms",
      element: <TermsAndConditions />,
    },
    {
      path: "/privacy",
      element: <PrivacyPolicy />,
    },
    {
      path: "/reset",
      element: <ResetPassword />,
    },
    {
      path: "/seller/stripe/refresh",
      element: <StripeOnboardingRefresh />
    }

  ]);
  return <>
    <VersionChecker />
    <RouterProvider router={router} />;
  </>
}

export default App;