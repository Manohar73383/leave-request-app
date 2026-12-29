sap.ui.define(["leave/request/controller/BaseController"], function (BaseController) {
  "use strict";

  return BaseController.extend("leave.request.controller.Home", {
    onOpenApply: function () {
      this.navTo("apply");
    },

    onOpenRequests: function () {
      this.navTo("requests");
    }
  });
});
