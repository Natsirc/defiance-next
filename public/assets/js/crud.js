(function () {
  "use strict";

  var API_BASE = window.DEFIANCE_API_BASE || "https://defiance-spring.onrender.com/api";
  var root = document.getElementById("crudRoot");
  var baseEl = document.getElementById("apiBase");
  if (baseEl) baseEl.textContent = API_BASE;

  var models = [
    {
      key: "users",
      title: "Users",
      endpoint: "/users",
      fields: [
        "firstName",
        "middleName",
        "lastName",
        "email",
        "phone",
        "addressLine",
        "barangay",
        "city",
        "province",
        "postalCode",
        "isAdmin"
      ]
    },
    {
      key: "products",
      title: "Products",
      endpoint: "/products",
      fields: ["name", "price", "image", "category", "isActive", "stock"]
    },
    {
      key: "orders",
      title: "Orders",
      endpoint: "/orders",
      fields: [
        "userId",
        "fullName",
        "email",
        "phone",
        "addressLine",
        "barangay",
        "city",
        "province",
        "postalCode",
        "paymentMethod",
        "receiptPath",
        "total",
        "status"
      ]
    },
    {
      key: "order-items",
      title: "Order Items",
      endpoint: "/order-items",
      fields: ["orderId", "productId", "qty", "price", "subtotal"]
    },
    {
      key: "cart-items",
      title: "Cart Items",
      endpoint: "/cart-items",
      fields: ["cartId", "productId", "qty", "price", "subtotal"]
    }
  ];

  function buildSection(model) {
    var section = document.createElement("div");
    section.className = "crud-section";

    var header = document.createElement("div");
    header.className = "crud-toolbar";
    header.innerHTML =
      "<div>" +
      "<h4>" + model.title + "</h4>" +
      "<p class=\"crud-sub\">" + model.endpoint + "</p>" +
      "</div>" +
      "<button class=\"main-dark-button crud-btn\" data-action=\"refresh\">Refresh</button>";

    var actions = document.createElement("div");
    actions.className = "crud-actions";

    var createCard = document.createElement("div");
    createCard.className = "card p-3";
    createCard.innerHTML =
      "<h5>Create</h5>" +
      model.fields.map(function (field) {
        if (field === "isAdmin") {
          return "<div class=\"form-group\">" +
            "<label>" + field + "</label>" +
            "<select class=\"form-control\" name=\"" + field + "\">" +
            "<option value=\"false\">No</option>" +
            "<option value=\"true\">Yes</option>" +
            "</select>" +
            "</div>";
        }
        return "<div class=\"form-group\">" +
          "<label>" + field + "</label>" +
          "<input class=\"form-control\" name=\"" + field + "\" />" +
          "</div>";
      }).join("") +
      "<button class=\"main-dark-button mt-2\" data-action=\"create\">Create</button>";

    var updateCard = document.createElement("div");
    updateCard.className = "card p-3";
    updateCard.innerHTML =
      "<h5>Update</h5>" +
      "<div class=\"form-group\"><label>ID</label><input class=\"form-control\" name=\"id\" /></div>" +
      model.fields.map(function (field) {
        if (field === "isAdmin") {
          return "<div class=\"form-group\">" +
            "<label>" + field + "</label>" +
            "<select class=\"form-control\" name=\"" + field + "\">" +
            "<option value=\"false\">No</option>" +
            "<option value=\"true\">Yes</option>" +
            "</select>" +
            "</div>";
        }
        return "<div class=\"form-group\">" +
          "<label>" + field + "</label>" +
          "<input class=\"form-control\" name=\"" + field + "\" />" +
          "</div>";
      }).join("") +
      "<button class=\"main-dark-button mt-2\" data-action=\"update\">Update</button>";

    var deleteCard = document.createElement("div");
    deleteCard.className = "card p-3";
    deleteCard.innerHTML =
      "<h5>Delete</h5>" +
      "<div class=\"form-group\"><label>ID</label><input class=\"form-control\" name=\"id\" /></div>" +
      "<button class=\"main-dark-button mt-2\" data-action=\"delete\">Delete</button>";

    actions.appendChild(createCard);
    actions.appendChild(updateCard);
    actions.appendChild(deleteCard);

    var list = document.createElement("div");
    list.className = "mt-3";
    list.innerHTML = "<h5>Items</h5><pre class=\"crud-json\">[]</pre>";

    section.appendChild(header);
    section.appendChild(actions);
    section.appendChild(list);

    wireActions(section, model, list.querySelector("pre"));

    return section;
  }

  function collectInputs(container) {
    var inputs = container.querySelectorAll("input");
    var data = {};
    inputs.forEach(function (input) {
      if (!input.name) return;
      data[input.name] = input.value;
    });
    return data;
  }

  function parsePayload(data) {
    Object.keys(data).forEach(function (key) {
      if (data[key] === "") {
        data[key] = null;
        return;
      }
      if (data[key] === "true") data[key] = true;
      if (data[key] === "false") data[key] = false;
      if (!isNaN(data[key]) && key !== "postalCode" && key !== "phone" && key !== "cartId") {
        data[key] = Number(data[key]);
      }
    });
    return data;
  }

  function wireActions(section, model, output) {
    var headerBtn = section.querySelector("[data-action='refresh']");
    var createBtn = section.querySelector("[data-action='create']");
    var updateBtn = section.querySelector("[data-action='update']");
    var deleteBtn = section.querySelector("[data-action='delete']");

    function refresh() {
      var listUrl = API_BASE + model.endpoint;
      if (model.key === "products") {
        listUrl = API_BASE + "/products?all=1";
      }
      fetch(listUrl)
        .then(function (res) { return res.json(); })
        .then(function (data) {
          var list = data;
          if (data && data.success) {
            if (data[model.key] && Array.isArray(data[model.key])) {
              list = data[model.key];
            } else if (model.key === "products" && Array.isArray(data.products)) {
              list = data.products;
            } else if (model.key === "orders" && Array.isArray(data.orders)) {
              list = data.orders;
            } else if (model.key === "users" && Array.isArray(data.users)) {
              list = data.users;
            }
          }
          output.textContent = JSON.stringify(list, null, 2);
        })
        .catch(function () {
          output.textContent = "[]";
        });
    }

    headerBtn.addEventListener("click", refresh);

    createBtn.addEventListener("click", function () {
      var data = parsePayload(collectInputs(createBtn.closest(".card")));
      fetch(API_BASE + model.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      })
        .then(function (res) { return res.json(); })
        .then(function () { refresh(); });
    });

    updateBtn.addEventListener("click", function () {
      var data = parsePayload(collectInputs(updateBtn.closest(".card")));
      var id = data.id;
      delete data.id;
      if (!id) return;
      fetch(API_BASE + model.endpoint + "/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      })
        .then(function (res) { return res.json(); })
        .then(function () { refresh(); });
    });

    deleteBtn.addEventListener("click", function () {
      var data = parsePayload(collectInputs(deleteBtn.closest(".card")));
      var id = data.id;
      if (!id) return;
      fetch(API_BASE + model.endpoint + "/" + id, { method: "DELETE" })
        .then(function () { refresh(); });
    });

    refresh();
  }

  if (root) {
    models.forEach(function (model) {
      root.appendChild(buildSection(model));
    });
  }
})();
