import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import Navbar from "./components/Navbar";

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


function AppLayout() {
  const location = useLocation();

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
          element={<Checkout />}
        />
         
        <Route path="/restaurant" element={<RestaurantPage />} />

        <Route
          path="/payment"
          element={<PaymentPage />}
        />

        <Route
          path="/tracking"
          element={<TrackingPage />}
        />

        <Route path="/about" element={<AboutPage />} />

        <Route
          path="/orders"
          element={<MyOrders />}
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
          element={<CustomerDashboard />}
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
          element={<CustomerProfile />}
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