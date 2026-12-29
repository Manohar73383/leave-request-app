sap.ui.define(["leave/request/controller/BaseController", "sap/m/MessageToast"], function (BaseController, MessageToast) {
  "use strict";

  return BaseController.extend("leave.request.controller.Apply", {
    // Show the balance of the year the leave starts in.
    onFromChange: function (event) {
      const value = event.getParameter("value");
      if (event.getParameter("valid") && value) {
        this.getView().getModel().setProperty("/year", value.slice(0, 4));
        this.session().loadBalances();
      }
    },

    onSubmit: async function () {
      const model = this.getView().getModel();
      if (await this.session().send("api/leaves", "POST", model.getProperty("/form"))) {
        model.setProperty("/form", { leave_type: "CASUAL" });
        MessageToast.show("Leave request submitted");
        this.navTo("requests");
      }
    }
  });
});
