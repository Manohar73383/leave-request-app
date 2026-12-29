sap.ui.define(["leave/request/controller/BaseController"], function (BaseController) {
  "use strict";

  return BaseController.extend("leave.request.controller.Dashboard", {
    onYearChange: function () {
      this.session().loadDashboard();
    }
  });
});
