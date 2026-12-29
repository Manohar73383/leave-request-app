sap.ui.define(["leave/request/controller/BaseController", "sap/m/MessageToast"], function (BaseController, MessageToast) {
  "use strict";

  return BaseController.extend("leave.request.controller.Expenses", {
    onSubmit: async function () {
      const model = this.getView().getModel();
      if (await this.session().send("api/expenses", "POST", model.getProperty("/expense"))) {
        model.setProperty("/expense", { category: "TRAVEL" });
        MessageToast.show("Expense claim submitted");
        this.session().loadExpenses();
      }
    },

    onDecide: async function (status, event) {
      const { id } = event.getSource().getBindingContext().getObject();
      if (await this.session().send("api/expenses/" + id, "PATCH", { status })) {
        this.session().loadExpenses();
      }
    }
  });
});
