import {
  useEffect,
  useState,
} from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import { getCustomerToken } from "./utils/session";

/* Public */
import LandingPage from "./pages/LandingPage";
import SearchPage from "./pages/SearchPage";

/* Customer */
import RegisterStudent from "./pages/RegisterStudent";
import RegisterEmployee from "./pages/RegisterEmployee";
import CustomerLogin from "./pages/CustomerLogin";
import OtpVerify from "./pages/OtpVerify";
import AddressPage from "./pages/AddressPage";
import PublicDeals from "./pages/PublicDeals";
import FoodDetails from "./pages/FoodDetails";
import Checkout from "./pages/Checkout";
import PaymentPage from "./pages/PaymentPage";
import TrackingPage from "./pages/TrackingPage";
import MyOrders from "./pages/MyOrders";
import RoleSelect from "./pages/RoleSelect";
import CustomerProfile from "./pages/CustomerProfile";
import CustomerType from "./pages/CustomerType";
import CustomerDashboard from "./pages/CustomerDashboard";
import AboutPage from "./pages/AboutPage";
import RestaurantPage from "./pages/RestaurantPage";

/* Restaurant */
import RestaurantRegister from "./pages/RestaurantRegister";
import RestaurantLogin from "./pages/RestaurantLogin";
import RestaurantDashboard from "./pages/RestaurantDashboard";


function ProtectedCustomerRoute({ children }) {
  const [, setAuthCheck] = useState(0);

  useEffect(() => {
    const recheckAuthentication = () => {
      setAuthCheck((current) => current + 1);
    };

    window.addEventListener("pageshow", recheckAuthentication);
    window.addEventListener("popstate", recheckAuthentication);
    window.addEventListener("storage", recheckAuthentication);

    return () => {
      window.removeEventListener("pageshow", recheckAuthentication);
      window.removeEventListener("popstate", recheckAuthentication);
      window.removeEventListener("storage", recheckAuthentication);
    };
  }, []);

  const token = getCustomerToken();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}


function AppLayout() {
  const location = useLocation();

  // Revalidate protected pages when the browser restores them from history.
  useEffect(() => {
    const protectedPaths = [
      "/checkout",
      "/payment",
      "/tracking",
      "/orders",
      "/customer/dashboard",
      "/profile",
    ];

    const handlePageShow = (event) => {
      if (!event.persisted) return;

      const currentPath = window.location.pathname;

      if (
        protectedPaths.includes(currentPath) &&
        !getCustomerToken()
      ) {
        window.location.replace("/login");
      }
    };

    window.addEventListener("pageshow", handlePageShow);

    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  const noGlobalUIPaths = [
    "/search",
    "/login",
    "/login/student",
    "/login/employee",
    "/restaurant/login",
    "/restaurant/register",
  ];

  const hideGlobalUI = noGlobalUIPaths.includes(location.pathname);

  return (
    <>
      {!hideGlobalUI && <Navbar />}

      <Routes>
        {/* Public */}

        <Route
          path="/"
          element={<LandingPage />}
        />

        <Route
          path="/search"
          element={<SearchPage />}
        />

        {/* Customer */}

        <Route
          path="/register/student"
          element={<RegisterStudent />}
        />

        <Route
          path="/register/employee"
          element={<RegisterEmployee />}
        />

        <Route
          path="/login"
          element={<CustomerLogin />}
        />

        <Route
          path="/otp"
          element={<OtpVerify />}
        />

        <Route
          path="/address"
          element={<AddressPage />}
        />

        <Route
          path="/restaurants"
          element={<PublicDeals />}
        />

        <Route
          path="/food/:id"
          element={<FoodDetails />}
        />

        <Route
          path="/checkout"
          element={
            <ProtectedCustomerRoute>
              <Checkout />
            </ProtectedCustomerRoute>
          }
        />
         
        <Route path="/restaurant" element={<RestaurantPage />} />

        <Route
          path="/payment"
          element={
            <ProtectedCustomerRoute>
              <PaymentPage />
            </ProtectedCustomerRoute>
          }
        />

        <Route
          path="/tracking"
          element={
            <ProtectedCustomerRoute>
              <TrackingPage />
            </ProtectedCustomerRoute>
          }
        />

        <Route path="/about" element={<AboutPage />} />

        <Route
          path="/orders"
          element={
            <ProtectedCustomerRoute>
              <MyOrders />
            </ProtectedCustomerRoute>
          }
        />

        <Route
          path="/entry"
          element={<RoleSelect />}
        />

        <Route
          path="/customer/type"
          element={<CustomerType />}
        />

        <Route
          path="/customer/dashboard"
          element={
            <ProtectedCustomerRoute>
              <CustomerDashboard />
            </ProtectedCustomerRoute>
          }
        />

        <Route
          path="/login/student"
          element={<CustomerLogin />}
        />

        <Route
          path="/login/employee"
          element={<CustomerLogin />}
        />

        <Route
          path="/profile"
          element={
            <ProtectedCustomerRoute>
              <CustomerProfile />
            </ProtectedCustomerRoute>
          }
        />

        {/* Restaurant */}

        <Route
          path="/restaurant/register"
          element={<RestaurantRegister />}
        />

        <Route
          path="/restaurant/login"
          element={<RestaurantLogin />}
        />

        <Route
          path="/restaurant/dashboard"
          element={<RestaurantDashboard />}
        />
      </Routes>
    </>
  );
}


export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}