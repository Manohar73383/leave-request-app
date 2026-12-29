sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
  "use strict";

  return Controller.extend("leave.request.controller.BaseController", {
    session: function () {
      return this.getOwnerComponent().session;
    },

    navTo: function (route) {
      this.getOwnerComponent().getRouter().navTo(route);
    }
  });
});
