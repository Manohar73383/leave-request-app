sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast"
], function (Controller, JSONModel, MessageToast) {
  "use strict";

  const emptyState = () => ({ login: {}, user: {}, form: {}, leaves: [] });

  return Controller.extend("leave.request.controller.App", {
    onInit: function () {
      this.getView().setModel(new JSONModel(emptyState()));
      this._token = null;
    },

    onLogin: async function () {
      const model = this.getView().getModel();
      const result = await this._send("api/login", "POST", model.getProperty("/login"));
      if (result) {
        this._token = result.token;
        model.setData({ ...emptyState(), user: result.user });
        this.byId("app").to(this.byId("home"));
        this._load();
      }
    },

    onLogout: async function () {
      await this._send("api/logout", "POST");
      this._showLogin();
    },

    onSubmit: async function () {
      const model = this.getView().getModel();
      if (await this._send("api/leaves", "POST", model.getProperty("/form"))) {
        model.setProperty("/form", {});
        this._load();
      }
    },

    onDecide: async function (status, event) {
      const { id } = event.getSource().getBindingContext().getObject();
      if (await this._send("api/leaves/" + id, "PATCH", { status })) {
        this._load();
      }
    },

    _showLogin: function () {
      this._token = null;
      this.getView().getModel().setData(emptyState());
      const app = this.byId("app");
      app.to(app.getPages()[0]);
    },

    _load: async function () {
      const leaves = await this._send("api/leaves", "GET");
      if (leaves) {
        this.getView().getModel().setProperty("/leaves", leaves);
      }
    },

    _send: async function (url, method, body) {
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
            this._showLogin();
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
