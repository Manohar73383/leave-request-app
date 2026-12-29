sap.ui.define(["leave/request/controller/BaseController", "sap/m/MessageToast"], function (BaseController, MessageToast) {
  "use strict";

  return BaseController.extend("leave.request.controller.Apply", {
    onSubmit: async function () {
      const model = this.getView().getModel();
      if (await this.session().send("api/leaves", "POST", model.getProperty("/form"))) {
        model.setProperty("/form", {});
        MessageToast.show("Leave request submitted");
        this.navTo("requests");
      }
    }
  });
});
