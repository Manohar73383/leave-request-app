sap.ui.define(["sap/ui/base/Object", "sap/m/MessageToast"], function (BaseObject, MessageToast) {
  "use strict";

  const emptyState = () => ({
    route: "login", login: {}, user: {}, form: { leave_type: "CASUAL" }, leaves: [],
    balances: [], dashboard: {}, expenses: [], expense: { category: "TRAVEL" }, year: String(new Date().getFullYear()),
    years: [0, 1].map((offset) => ({ year: String(new Date().getFullYear() + offset) })),
    counts: { PENDING: 0, APPROVED: 0, REJECTED: 0 }
  });

  return BaseObject.extend("leave.request.service.Session", {
    constructor: function (component) {
      this._component = component;
      this._token = null;
    },

    isLoggedIn: function () {
      return !!this._token;
    },

    reset: function () {
      this._token = null;
      this._component.getModel().setData(emptyState());
    },

    login: async function () {
      const model = this._component.getModel();
      const result = await this.send("api/login", "POST", model.getProperty("/login"));
      if (result) {
        this._token = result.token;
        model.setData({ ...emptyState(), user: result.user });
      }
      return !!result;
    },

    logout: async function () {
      await this.send("api/logout", "POST");
      this.reset();
      this._component.getRouter().navTo("login");
    },

    loadBalances: async function () {
      const model = this._component.getModel();
      const balances = await this.send("api/balances?year=" + model.getProperty("/year"), "GET");
      if (balances) {
        model.setProperty("/balances", balances);
      }
    },

    loadDashboard: async function () {
      const model = this._component.getModel();
      const dashboard = await this.send("api/dashboard?year=" + model.getProperty("/year"), "GET");
      if (dashboard) {
        model.setProperty("/dashboard", dashboard);
      }
    },

    loadExpenses: async function () {
      const expenses = await this.send("api/expenses", "GET");
      if (expenses) {
        this._component.getModel().setProperty("/expenses", expenses);
      }
    },

    loadLeaves: async function () {
      const leaves = await this.send("api/leaves", "GET");
      if (!leaves) {
        return;
      }
      const counts = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
      leaves.forEach((leave) => { counts[leave.status] += 1; });
      this._component.getModel().setProperty("/leaves", leaves);
      this._component.getModel().setProperty("/counts", counts);
    },

    send: async function (url, method, body) {
      try {
        const headers = { "Content-Type": "application/json" };
        if (this._token) {
          headers.Authorization = "Bearer " + this._token;
        }
        const response = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
        const data = await response.json();
        if (!response.ok) {
          MessageToast.show(data.error);
          // An expired session sends the user back to the login page.
          if (response.status === 401 && this._token) {
            this.reset();
            this._component.getRouter().navTo("login");
          }
          return null;
        }
        return data;
      } catch (error) {
        MessageToast.show("Server not reachable");
        return null;
      }
    }
  });
});
