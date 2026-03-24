sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox",
    "sap/m/MessageToast"
], function (Controller, Filter, FilterOperator, MessageBox, MessageToast) {
    "use strict";

    return Controller.extend("gestionpiecesodata.controller.List", {

        onInit: function () {
            var oTable = this.byId("tablePieces");
            oTable.attachEventOnce("updateFinished", function (oEvent) {
                var iCount = oEvent.getParameter("total");
                this.byId("rowCountText").setText(iCount + " résultat(s)");
            }.bind(this));
        },

        
        onTableUpdateFinished: function (oEvent) {
            var iTotal = oEvent.getParameter("total");
            this.byId("rowCountText").setText(iTotal + " résultat(s)");
            this._updateStatCards();
        },

        
        _updateStatCards: function () {
            var oTable   = this.byId("tablePieces");
            var aItems   = oTable.getItems();
            var iTotal   = aItems.length;
            var iDebits  = 0;
            var iCredits = 0;

            aItems.forEach(function (oItem) {
                var sShkzg = oItem.getBindingContext().getProperty("Shkzg");
                if (sShkzg === "D") { iDebits++; }
                else if (sShkzg === "C") { iCredits++; }
            });

            this.byId("statTotal").setText(iTotal);
            this.byId("statDebits").setText(iDebits);
            this.byId("statCredits").setText(iCredits);
        },

        
        // RECHERCHE 
        
        onSearch: function (oEvent) {
            var sQuery = oEvent.getParameter("newValue")
                      || oEvent.getParameter("query")
                      || "";

            var oTable   = this.byId("tablePieces");
            var oBinding = oTable.getBinding("items");

            if (sQuery) {
                var aFilters = [
                    new Filter("Butxt", FilterOperator.Contains, sQuery),
                    new Filter("Belnr", FilterOperator.Contains, sQuery),
                    new Filter("Gjahr", FilterOperator.Contains, sQuery)
                ];
                oBinding.filter(new Filter({
                    filters: aFilters,
                    and: false
                }));
            } else {
                oBinding.filter([]);
            }
        },

        
        // EXPORT CSV
       
        onExport: function () {
            var oTable = this.byId("tablePieces");
            var aItems = oTable.getItems();

            var sCSV = "Nom Société,N° Pièce,Exercice,Code D/C,Montant\n";
            aItems.forEach(function (oItem) {
                var oCtx = oItem.getBindingContext();
                sCSV += oCtx.getProperty("Butxt") + ","
                      + oCtx.getProperty("Belnr") + ","
                      + oCtx.getProperty("Gjahr") + ","
                      + oCtx.getProperty("Shkzg") + ","
                      + oCtx.getProperty("Dmbtr") + "\n";
            });

            var oBlob = new Blob([sCSV], { type: "text/csv;charset=utf-8;" });
            var sUrl  = URL.createObjectURL(oBlob);
            var oLink = document.createElement("a");
            oLink.href     = sUrl;
            oLink.download = "pieces_comptables.csv";
            oLink.click();
            MessageToast.show("Export réussi !");
        },

        
        //  AJOUT
       
        onAdd: function () {
            this.byId("inputNomSociete").setValue("").setValueState("None");
            this.byId("inputBukrs").setValue("").setValueState("None");
            this.byId("inputNumeroPiece").setValue("").setValueState("None");
            this.byId("inputExercice").setValue("").setValueState("None");
            this.byId("inputMontant").setValue("").setValueState("None");
            this.byId("inputDateComptable").setValue("").setValueState("None");
            this.byId("inputTypePiece").setValue("");
            this.byId("radioDebitCredit").setSelectedIndex(-1);
            this.byId("radioTypeCompte").setSelectedIndex(-1);

            
            var oToday = new Date();
            var sDay   = String(oToday.getDate()).padStart(2, "0");
            var sMonth = String(oToday.getMonth() + 1).padStart(2, "0");
            var sYear  = oToday.getFullYear();
            this.byId("inputDateDocument")
                .setValue(sDay + "." + sMonth + "." + sYear)
                .setValueState("None");

            this.byId("addDialog").open();
        },

      
        onCloseDialog: function () {
            this.byId("addDialog").close();
        },

        
        //  MODIFICATION
        
        onEdit: function (oEvent) {
            var oButton = oEvent.getSource();
            var oCtx    = oButton.getParent().getBindingContext();

            var sBukrs = oCtx.getProperty("Bukrs");
            var sBelnr = oCtx.getProperty("Belnr").padStart(10, "0");
            var sGjahr = oCtx.getProperty("Gjahr");

           
            this._sEditBukrs = sBukrs;
            this._sEditBelnr = sBelnr;
            this._sEditGjahr = sGjahr;

            // Charger l'entité
            var oModel = this.getOwnerComponent().getModel();
            var sPath  = "/PieceComptableSet(Bukrs='"
                       + sBukrs + "',Belnr='"
                       + sBelnr + "',Gjahr='"
                       + sGjahr + "')";

            oModel.read(sPath, {
                success: function (oData) {
                    this._prefillEditDialog(oData);
                    this.byId("editDialog").open();
                }.bind(this),
                error: function () {
                    MessageBox.error("Impossible de charger les données de la pièce.");
                }
            });
        },

        
        // MODIFICATION
       
        _prefillEditDialog: function (oData) {

            
            //console.log("Hbudat reçu :", oData.Hbudat, typeof oData.Hbudat);
            //console.log("Bldat reçu  :", oData.Bldat,  typeof oData.Bldat);

            
            ["editNomSociete", "editBukrs", "editNumeroPiece",
             "editExercice", "editMontant",
             "editDateComptable", "editDateDocument"].forEach(function (sId) {
                this.byId(sId).setValueState("None");
            }.bind(this));

            
            this.byId("editNomSociete").setValue(oData.Butxt || "");
            this.byId("editBukrs").setValue(oData.Bukrs      || "");
            this.byId("editNumeroPiece").setValue(
                oData.Belnr ? String(parseInt(oData.Belnr, 10)) : ""
            );
            this.byId("editExercice").setValue(oData.Gjahr   || "");
            this.byId("editMontant").setValue(oData.Dmbtr    || "");
            this.byId("editTypePiece").setValue(oData.Blart  || "");

           
            var iDCIndex = oData.Shkzg === "D" ? 0
                         : oData.Shkzg === "C" ? 1 : -1;
            this.byId("editRadioDebitCredit").setSelectedIndex(iDCIndex);

            
            var iTCIndex = ["K", "D", "S"].indexOf(oData.Koart);
            this.byId("editRadioTypeCompte").setSelectedIndex(iTCIndex);

            
            this.byId("editDateComptable").setValue(
                this._odataDateToDisplay(oData.Hbudat)
            );
            this.byId("editDateDocument").setValue(
                this._odataDateToDisplay(oData.Bldat)
            );
        },

      
        _odataDateToDisplay: function (oRawDate) {
            if (!oRawDate) { return ""; }

            var oDate;

            if (oRawDate instanceof Date) {
                oDate = oRawDate;

            } else if (typeof oRawDate === "string") {
                var oMatchTs = /\/Date\((-?\d+)([+-]\d+)?\)\//.exec(oRawDate);
                if (oMatchTs) {
                    oDate = new Date(parseInt(oMatchTs[1], 10));

                
                } else if (/^\d{4}-\d{2}-\d{2}/.test(oRawDate)) {
                    oDate = new Date(oRawDate);

                
                } else if (/^\d{8}$/.test(oRawDate)) {
                    oDate = new Date(
                        parseInt(oRawDate.substring(0, 4), 10),
                        parseInt(oRawDate.substring(4, 6), 10) - 1,
                        parseInt(oRawDate.substring(6, 8), 10)
                    );
                } else {
                    console.warn("Format de date non reconnu :", oRawDate);
                    return "";
                }
            } else {
                console.warn("Type de date non reconnu :", typeof oRawDate, oRawDate);
                return "";
            }

            if (isNaN(oDate.getTime())) {
                console.warn("Date invalide après conversion :", oRawDate);
                return "";
            }

            
            var sDay   = String(oDate.getUTCDate()).padStart(2, "0");
            var sMonth = String(oDate.getUTCMonth() + 1).padStart(2, "0");
            return sDay + "." + sMonth + "." + oDate.getUTCFullYear();
        },

      
        onCloseEditDialog: function () {
            this.byId("editDialog").close();
        },

     //validation des champs
        onNumeroPieceChange: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oInput = this.byId("inputNumeroPiece");
            if (!/^\d+$/.test(sValue) && sValue !== "") {
                oInput.setValueState("Error");
            } else { oInput.setValueState("None"); }
        },

        
        onEditNumeroPieceChange: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oInput = this.byId("editNumeroPiece");
            if (!/^\d+$/.test(sValue) && sValue !== "") {
                oInput.setValueState("Error");
            } else { oInput.setValueState("None"); }
        },

      
        onExerciceChange: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oInput = this.byId("inputExercice");
            var iYear  = parseInt(sValue);
            if (sValue === "") {
                oInput.setValueState("None");
            } else if (!/^\d{4}$/.test(sValue) || iYear < 1999 || iYear > 2026) {
                oInput.setValueState("Error");
            } else { oInput.setValueState("None"); }
        },

      
        onEditExerciceChange: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oInput = this.byId("editExercice");
            var iYear  = parseInt(sValue);
            if (sValue === "") {
                oInput.setValueState("None");
            } else if (!/^\d{4}$/.test(sValue) || iYear < 1999 || iYear > 2026) {
                oInput.setValueState("Error");
            } else { oInput.setValueState("None"); }
        },

        onMontantChange: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oInput = this.byId("inputMontant");
            var fValue = parseFloat(sValue);
            if (sValue === "") {
                oInput.setValueState("None");
            } else if (isNaN(fValue) || fValue <= 0 ||
                       !/^\d+(\.\d+)?$/.test(sValue)) {
                oInput.setValueState("Error");
            } else { oInput.setValueState("None"); }
        },

      
        onEditMontantChange: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oInput = this.byId("editMontant");
            var fValue = parseFloat(sValue);
            if (sValue === "") {
                oInput.setValueState("None");
            } else if (isNaN(fValue) || fValue <= 0 ||
                       !/^\d+(\.\d+)?$/.test(sValue)) {
                oInput.setValueState("Error");
            } else { oInput.setValueState("None"); }
        },

        // creation
        onSave: function () {
            var bValid = true;

            var sNom      = this.byId("inputNomSociete").getValue().trim();
            var sBukrs    = this.byId("inputBukrs").getValue().trim();
            var sNum      = this.byId("inputNumeroPiece").getValue().trim();
            var sEx       = this.byId("inputExercice").getValue().trim();
            var sMont     = this.byId("inputMontant").getValue().trim();
            var sDateComp = this.byId("inputDateComptable").getValue().trim();
            var sDateDoc  = this.byId("inputDateDocument").getValue().trim();
            var sTypeP    = this.byId("inputTypePiece").getValue().trim();
            var iDCIndex  = this.byId("radioDebitCredit").getSelectedIndex();
            var iTCIndex  = this.byId("radioTypeCompte").getSelectedIndex();

            if (!sNom) {
                this.byId("inputNomSociete").setValueState("Error"); bValid = false;
            } else { this.byId("inputNomSociete").setValueState("None"); }

            if (!sBukrs) {
                this.byId("inputBukrs").setValueState("Error"); bValid = false;
            } else { this.byId("inputBukrs").setValueState("None"); }

            if (!sNum || !/^\d+$/.test(sNum)) {
                this.byId("inputNumeroPiece").setValueState("Error"); bValid = false;
            } else { this.byId("inputNumeroPiece").setValueState("None"); }

            var iYear = parseInt(sEx);
            if (!sEx || !/^\d{4}$/.test(sEx) || iYear < 1999 || iYear > 2026) {
                this.byId("inputExercice").setValueState("Error"); bValid = false;
            } else { this.byId("inputExercice").setValueState("None"); }

            var fMont = parseFloat(sMont);
            if (!sMont || isNaN(fMont) || fMont <= 0 ||
                !/^\d+(\.\d+)?$/.test(sMont)) {
                this.byId("inputMontant").setValueState("Error"); bValid = false;
            } else { this.byId("inputMontant").setValueState("None"); }

            if (!sDateComp) {
                this.byId("inputDateComptable").setValueState("Error"); bValid = false;
            } else { this.byId("inputDateComptable").setValueState("None"); }

            if (!sDateDoc) {
                this.byId("inputDateDocument").setValueState("Error"); bValid = false;
            } else { this.byId("inputDateDocument").setValueState("None"); }

            if (iDCIndex === -1 || iTCIndex === -1) { bValid = false; }

            if (!bValid) {
                MessageBox.error(
                    "Veuillez corriger les champs en erreur.",
                    { title: "Formulaire invalide" }
                );
                return;
            }

            var sDC = iDCIndex === 0 ? "D" : "C";
            var sTC = ["K", "D", "S"][iTCIndex];

            var aDateComp = sDateComp.split(".");
            var oDateComp = new Date(aDateComp[2], aDateComp[1] - 1, aDateComp[0]);
            var aDateDoc  = sDateDoc.split(".");
            var oDateDoc  = new Date(aDateDoc[2], aDateDoc[1] - 1, aDateDoc[0]);

            var oNewPiece = {
                Bukrs  : sBukrs,
                Belnr  : sNum.padStart(10, "0"),
                Gjahr  : sEx,
                Shkzg  : sDC,
                Dmbtr  : sMont,
                Hbudat : "/Date(" + oDateComp.getTime() + ")/",
                Bldat  : "/Date(" + oDateDoc.getTime() + ")/",
                Blart  : sTypeP,
                Koart  : sTC,
                Butxt  : sNom
            };

            var oModel = this.getOwnerComponent().getModel();
            oModel.create("/PieceComptableSet", oNewPiece, {
                success: function () {
                    this.byId("addDialog").close();
                    MessageBox.success("Pièce créée avec succès !", { title: "Succès" });
                    oModel.refresh(true);
                }.bind(this),
                error: function (oError) {
                    var sMessage = "Erreur lors de la création";
                    try {
                        sMessage = JSON.parse(oError.responseText).error.message.value;
                    } catch (e) { sMessage = oError.message || sMessage; }
                    MessageBox.error(sMessage, { title: "Erreur" });
                }
            });
        },

        // màj
        onUpdate: function () {
            var bValid = true;

            var sNom      = this.byId("editNomSociete").getValue().trim();
            var sBukrs    = this.byId("editBukrs").getValue().trim();
            var sNum      = this.byId("editNumeroPiece").getValue().trim();
            var sEx       = this.byId("editExercice").getValue().trim();
            var sMont     = this.byId("editMontant").getValue().trim();
            var sDateComp = this.byId("editDateComptable").getValue().trim();
            var sDateDoc  = this.byId("editDateDocument").getValue().trim();
            var sTypeP    = this.byId("editTypePiece").getValue().trim();
            var iDCIndex  = this.byId("editRadioDebitCredit").getSelectedIndex();
            var iTCIndex  = this.byId("editRadioTypeCompte").getSelectedIndex();

            
            if (!sNom) {
                this.byId("editNomSociete").setValueState("Error"); bValid = false;
            } else { this.byId("editNomSociete").setValueState("None"); }

            if (!sBukrs) {
                this.byId("editBukrs").setValueState("Error"); bValid = false;
            } else { this.byId("editBukrs").setValueState("None"); }

            if (!sNum || !/^\d+$/.test(sNum)) {
                this.byId("editNumeroPiece").setValueState("Error"); bValid = false;
            } else { this.byId("editNumeroPiece").setValueState("None"); }

            var iYear = parseInt(sEx);
            if (!sEx || !/^\d{4}$/.test(sEx) || iYear < 1999 || iYear > 2026) {
                this.byId("editExercice").setValueState("Error"); bValid = false;
            } else { this.byId("editExercice").setValueState("None"); }

            var fMont = parseFloat(sMont);
            if (!sMont || isNaN(fMont) || fMont <= 0 ||
                !/^\d+(\.\d+)?$/.test(sMont)) {
                this.byId("editMontant").setValueState("Error"); bValid = false;
            } else { this.byId("editMontant").setValueState("None"); }

            if (!sDateComp) {
                this.byId("editDateComptable").setValueState("Error"); bValid = false;
            } else { this.byId("editDateComptable").setValueState("None"); }

            if (!sDateDoc) {
                this.byId("editDateDocument").setValueState("Error"); bValid = false;
            } else { this.byId("editDateDocument").setValueState("None"); }

            if (iDCIndex === -1 || iTCIndex === -1) { bValid = false; }

            if (!bValid) {
                MessageBox.error(
                    "Veuillez corriger les champs en erreur.",
                    { title: "Formulaire invalide" }
                );
                return;
            }

            var sDC = iDCIndex === 0 ? "D" : "C";
            var sTC = ["K", "D", "S"][iTCIndex];

            var aDateComp = sDateComp.split(".");
            var oDateComp = new Date(aDateComp[2], aDateComp[1] - 1, aDateComp[0]);
            var aDateDoc  = sDateDoc.split(".");
            var oDateDoc  = new Date(aDateDoc[2], aDateDoc[1] - 1, aDateDoc[0]);

            
            var oUpdatedPiece = {
                Bukrs  : this._sEditBukrs,
                Belnr  : this._sEditBelnr,
                Gjahr  : this._sEditGjahr,
                Shkzg  : sDC,
                Dmbtr  : sMont,
                Hbudat : "/Date(" + oDateComp.getTime() + ")/",
                Bldat  : "/Date(" + oDateDoc.getTime() + ")/",
                Blart  : sTypeP,
                Koart  : sTC,
                Butxt  : sNom
            };

            var oModel = this.getOwnerComponent().getModel();
            var sPath  = "/PieceComptableSet(Bukrs='"
                       + this._sEditBukrs + "',Belnr='"
                       + this._sEditBelnr + "',Gjahr='"
                       + this._sEditGjahr + "')";

            oModel.update(sPath, oUpdatedPiece, {
                success: function () {
                    this.byId("editDialog").close();
                    MessageBox.success(
                        "Pièce mise à jour avec succès !",
                        { title: "Succès" }
                    );
                    oModel.refresh(true);
                }.bind(this),
                error: function (oError) {
                    var sMessage = "Erreur lors de la mise à jour";
                    try {
                        sMessage = JSON.parse(oError.responseText).error.message.value;
                    } catch (e) { sMessage = oError.message || sMessage; }
                    MessageBox.error(sMessage, { title: "Erreur" });
                }
            });
        },

        // details
        onDetailPress: function (oEvent) {
            var oItem  = oEvent.getSource();
            var oCtx   = oItem.getBindingContext();

            var sBukrs = oCtx.getProperty("Bukrs");
            var sBelnr = oCtx.getProperty("Belnr").padStart(10, "0");
            var sGjahr = oCtx.getProperty("Gjahr");

            this.getOwnerComponent().getRouter().navTo("detail", {
                Bukrs : sBukrs,
                Belnr : sBelnr,
                Gjahr : sGjahr
            });
        },

        //suppression
        onDelete: function (oEvent) {
            var oButton = oEvent.getSource();
            var oCtx    = oButton.getParent().getBindingContext();

            var sBukrs = oCtx.getProperty("Bukrs");
            var sBelnr = oCtx.getProperty("Belnr").padStart(10, "0");
            var sGjahr = oCtx.getProperty("Gjahr");

            MessageBox.confirm(
                "Voulez-vous supprimer cette pièce ?", {
                onClose: function (sAction) {
                    if (sAction === MessageBox.Action.OK) {
                        var oModel = this.getOwnerComponent().getModel();
                        var sPath  = "/PieceComptableSet(Bukrs='"
                                   + sBukrs + "',Belnr='"
                                   + sBelnr + "',Gjahr='"
                                   + sGjahr + "')";

                        oModel.remove(sPath, {
                            success: function () {
                                MessageToast.show("Pièce supprimée avec succès !");
                                oModel.refresh(true);
                            },
                            error: function (oError) {
                                var sMessage = "Erreur lors de la suppression";
                                try {
                                    sMessage = JSON.parse(oError.responseText).error.message.value;
                                } catch (e) { sMessage = oError.message || sMessage; }
                                MessageBox.error(sMessage, { title: "Erreur" });
                            }
                        });
                    }
                }.bind(this)
            });
        }

    });
});