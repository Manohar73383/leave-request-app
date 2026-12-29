sap.ui.define([
  "leave/request/controller/BaseController",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator"
], function (BaseController, Filter, FilterOperator) {
  "use strict";

  return BaseController.extend("leave.request.controller.Requests", {
    onFilter: function (event) {
      const key = event.getParameter("item").getKey();
      const filters = key === "ALL" ? [] : [new Filter("status", FilterOperator.EQ, key)];
      this.byId("table").getBinding("items").filter(filters);
    },

    onDecide: async function (status, event) {
      const { id } = event.getSource().getBindingContext().getObject();
      if (await this.session().send("api/leaves/" + id, "PATCH", { status })) {
        this.session().loadLeaves();
      }
    }
  });
});
