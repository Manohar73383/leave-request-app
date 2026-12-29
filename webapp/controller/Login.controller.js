sap.ui.define(["leave/request/controller/BaseController"], function (BaseController) {
  "use strict";

  return BaseController.extend("leave.request.controller.Login", {
    onLogin: async function () {
      if (await this.session().login()) {
        this.navTo("home");
      }
    }
  });
});
