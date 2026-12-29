sap.ui.define(["leave/request/controller/BaseController"], function (BaseController) {
  "use strict";

  return BaseController.extend("leave.request.controller.App", {
    onMenuSelect: function (event) {
      this.navTo(event.getParameter("item").getKey());
    },

    onToggleMenu: function () {
      const page = this.byId("toolPage");
      page.setSideExpanded(!page.getSideExpanded());
    },

    onLogout: function () {
      this.session().logout();
    }
  });
});
