sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast"
], function (Controller, JSONModel, MessageToast) {
  "use strict";

  return Controller.extend("leave.request.controller.Main", {
    onInit: function () {
      this.getView().setModel(new JSONModel({ form: {}, leaves: [] }));
      this._load();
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

    _load: async function () {
      const leaves = await this._send("api/leaves", "GET");
      if (leaves) {
        this.getView().getModel().setProperty("/leaves", leaves);
      }
    },

    _send: async function (url, method, body) {
      try {
        const response = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: body && JSON.stringify(body)
        });
        const data = await response.json();
        if (!response.ok) {
          MessageToast.show(data.error);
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
