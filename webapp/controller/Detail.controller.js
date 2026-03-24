sap.ui.define([
    "sap/ui/core/mvc/Controller"
], function (Controller) {
    "use strict";

    return Controller.extend("gestionpiecesodata.controller.Detail", {

        onInit: function () {
            var oRouter = this.getOwnerComponent().getRouter();
            oRouter.getRoute("detail").attachPatternMatched(
                this._onRouteMatched, this
            );
        },

        _onRouteMatched: function (oEvent) {
            var oArgs  = oEvent.getParameter("arguments");
            var sBukrs = oArgs.Bukrs;
            var sBelnr = oArgs.Belnr;
            var sGjahr = oArgs.Gjahr;

            
            var sPath = "/PieceComptableSet(Bukrs='" + sBukrs +
                        "',Belnr='" + sBelnr +
                        "',Gjahr='" + sGjahr + "')";

            this.getView().bindElement({
                path: sPath,
                events: {
                    dataRequested: function () {},
                    dataReceived: function () {}
                }
            });
        },

        onNavBack: function () {
            this.getOwnerComponent().getRouter().navTo("list");
        }

    });
});