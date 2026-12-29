sap.ui.define([
  "sap/ui/core/UIComponent",
  "sap/ui/model/json/JSONModel",
  "leave/request/service/Session"
], function (UIComponent, JSONModel, Session) {
  "use strict";

  return UIComponent.extend("leave.request.Component", {
    metadata: { manifest: "json", interfaces: ["sap.ui.core.IAsyncContentCreation"] },

    init: function () {
      UIComponent.prototype.init.apply(this, arguments);
      this.setModel(new JSONModel());
      this.session = new Session(this);
      this.session.reset();

      const router = this.getRouter();
      // The token lives in memory only, so every other page needs a login first.
      router.attachBeforeRouteMatched(function (event) {
        const route = event.getParameter("name");
        if (route !== "login" && !this.session.isLoggedIn()) {
          // Redirect after this navigation finishes, or its page would cover the login page.
          setTimeout(function () { router.navTo("login", {}, true); });
          return;
        }
        if (route === "dashboard" && this.getModel().getProperty("/user/role") !== "MANAGER") {
          setTimeout(function () { router.navTo("home", {}, true); });
          return;
        }
        this.getModel().setProperty("/route", route);
        if (route !== "login") {
          this.session.loadLeaves();
          this.session.loadBalances();
          if (route === "expenses") {
            this.session.loadExpenses();
          }
          if (route === "dashboard") {
            this.session.loadDashboard();
          }
        }
      }, this);
      router.initialize();
    }
  });
});
