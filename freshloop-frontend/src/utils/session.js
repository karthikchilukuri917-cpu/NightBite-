// Customer session
export const getCustomerToken = () =>
  localStorage.getItem("customer_token");

export const getCustomerUser = () => {
  try {
    return JSON.parse(
      localStorage.getItem("customer_user") || "null"
    );
  } catch {
    return null;
  }
};

export const setCustomerSession = (token, user) => {
  localStorage.setItem("customer_token", token);
  localStorage.setItem("customer_user", JSON.stringify(user));
};

export const clearCustomerSession = () => {
  localStorage.removeItem("customer_token");
  localStorage.removeItem("customer_user");
};


// Restaurant session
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