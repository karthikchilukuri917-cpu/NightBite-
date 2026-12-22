// ================= CUSTOMER SESSION =================

export const getCustomerToken = () => {
  return (
    localStorage.getItem("customer_token") ||
    localStorage.getItem("token")
  );
};

export const getCustomerUser = () => {
  try {
    const user = JSON.parse(
      localStorage.getItem("customer_user") ||
      localStorage.getItem("user") ||
      "null"
    );

    if (!user) return null;

    return {
      ...user,
      role: "customer",
    };
  } catch {
    return null;
  }
};

export const setCustomerSession = (token, user) => {
  localStorage.setItem("customer_token", token);
  localStorage.setItem("customer_user", JSON.stringify(user));

  // Legacy compatibility
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
};

export const clearCustomerSession = () => {
  [
    "customer_token",
    "customer_user",
    "token",
    "user",
    "name",
    "userType",
    "latestOrder",
    "order",
    "cart",
  ].forEach((key) => localStorage.removeItem(key));

  sessionStorage.removeItem("nightbite_selected_address_id");
};


// ================= RESTAURANT SESSION =================

export const getRestaurantToken = () =>
  localStorage.getItem("restaurant_token");

export const getRestaurantUser = () => {
  try {
    return JSON.parse(
      localStorage.getItem("restaurant_user") || "null"
    );
  } catch {
    return null;
  }
};

export const setRestaurantSession = (token, user) => {
  localStorage.setItem("restaurant_token", token);
  localStorage.setItem("restaurant_user", JSON.stringify(user));
};

export const clearRestaurantSession = () => {
  localStorage.removeItem("restaurant_token");
  localStorage.removeItem("restaurant_user");
  localStorage.removeItem("restaurant_name");
};