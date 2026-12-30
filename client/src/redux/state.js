import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  token: null,
  listings: [],
  compareIds: [],
  toast: null,
};

export const userSlice = createSlice({
  name: "dreamnest",
  initialState,
  reducers: {
    setLogin: (state, action) => {
      state.user = action.payload.user || null;
      state.token = action.payload.token || null;
    },
    setUser: (state, action) => {
      state.user = action.payload || null;
    },
    setLogout: (state) => {
      state.user = null;
      state.token = null;
    },
    setListings: (state, action) => {
      state.listings = Array.isArray(action.payload?.listings)
        ? action.payload.listings
        : Array.isArray(action.payload)
        ? action.payload
        : [];
    },
    setWishList: (state, action) => {
      if (state.user) {
        state.user.wishList = Array.isArray(action.payload) ? action.payload : [];
      }
    },
    setCollections: (state, action) => {
      if (state.user) {
        state.user.collections = Array.isArray(action.payload) ? action.payload : [];
      }
    },
    setTripList: (state, action) => {
      if (state.user) {
        state.user.tripList = Array.isArray(action.payload) ? action.payload : [];
      }
    },
    setPropertyList: (state, action) => {
      if (state.user) {
        state.user.propertyList = Array.isArray(action.payload) ? action.payload : [];
      }
    },
    setReservationList: (state, action) => {
      if (state.user) {
        state.user.reservationList = Array.isArray(action.payload) ? action.payload : [];
      }
    },
    toggleCompareId: (state, action) => {
      const id = action.payload;
      if (!id) return;
      if (!Array.isArray(state.compareIds)) state.compareIds = [];
      if (state.compareIds.includes(id)) {
        state.compareIds = state.compareIds.filter((item) => item !== id);
      } else if (state.compareIds.length < 4) {
        state.compareIds.push(id);
      }
    },
    removeCompareId: (state, action) => {
      state.compareIds = (state.compareIds || []).filter((id) => id !== action.payload);
    },
    clearCompareIds: (state) => {
      state.compareIds = [];
    },
    showToast: (state, action) => {
      state.toast = {
        id: Date.now(),
        message: action.payload?.message || "",
        tone: action.payload?.tone || "info",
      };
    },
    clearToast: (state) => {
      state.toast = null;
    },
  },
});

export const {
  setLogin,
  setUser,
  setLogout,
  setListings,
  setWishList,
  setCollections,
  setTripList,
  setPropertyList,
  setReservationList,
  toggleCompareId,
  removeCompareId,
  clearCompareIds,
  showToast,
  clearToast,
} = userSlice.actions;

export default userSlice.reducer;
