/* global $ */
(function ($) {
  "use strict";

  var API_BASE = window.DEFIANCE_API_BASE || "https://defiance-spring.onrender.com/api";
  var TOKEN_KEY = "defiance_auth_token";
  var USER_KEY = "defiance_user";

  function normalizeImageUrl(url) {
    if (!url) return "";
    if (url.indexOf("http") === 0) return url;
    if (url.indexOf("/") === 0) {
      return API_BASE.replace(/\/api\/?$/, "") + url;
    }
    return url;
  }

  function setToken(token) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  function setUser(user) {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }

  function apiRequest(method, path, data) {
    var headers = {};
    var token = getToken();
    if (token) headers.Authorization = "Bearer " + token;

    return $.ajax({
      url: API_BASE + path,
      method: method,
      data: data ? JSON.stringify(data) : null,
      contentType: "application/json",
      dataType: "json",
      headers: headers
    });
  }

  function formatDate(value) {
    if (!value) return "";
    var d = new Date(value);
    if (isNaN(d.getTime())) return value;
    return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  function uploadProductImage(id, file) {
    if (!file) return $.Deferred().resolve().promise();
    var token = getToken();
    var headers = {};
    if (token) headers.Authorization = "Bearer " + token;

    var form = new FormData();
    form.append("image", file);

    return $.ajax({
      url: API_BASE + "/admin/products/" + id + "/image",
      method: "POST",
      data: form,
      processData: false,
      contentType: false,
      headers: headers
    });
  }

  function showAdmin(loggedIn) {
    if (loggedIn) {
      $("#adminLogin").hide();
      $("#adminDashboard").show();
      $("#adminStatus").text("Signed in as admin.");
    } else {
      $("#adminLogin").show();
      $("#adminDashboard").hide();
      $("#adminStatus").text("Please sign in.");
    }
  }

  function ensureAdmin() {
    var token = getToken();
    if (!token) {
      showAdmin(false);
      return;
    }
    apiRequest("GET", "/auth/me")
      .done(function (resp) {
        if (resp && resp.success && resp.user && resp.user.is_admin) {
          setUser(resp.user);
          showAdmin(true);
          loadOrders();
          loadProducts();
          loadUsers();
        } else {
          setToken("");
          setUser(null);
          showAdmin(false);
        }
      })
      .fail(function () {
        setToken("");
        setUser(null);
        showAdmin(false);
      });
  }

  function loadOrders() {
    apiRequest("GET", "/admin/orders")
      .done(function (resp) {
        var $tbody = $("#ordersTable tbody");
        $tbody.empty();
        if (!resp || !resp.success || !resp.orders) return;
        var items = resp.orders.data || resp.orders;
        items.forEach(function (o) {
          var receipt = o.receipt_url ? '<a href="' + o.receipt_url + '" target="_blank">View</a>' : '-';
          var row = ''
            + '<tr>'
            + '<td>' + o.id + '</td>'
            + '<td>' + o.full_name + '</td>'
            + '<td>' + o.total + '</td>'
            + '<td>' + (o.payment_method || 'gcash') + '</td>'
            + '<td>' + receipt + '</td>'
            + '<td>'
            + '<select class="form-control order-status" data-id="' + o.id + '">'
            +   '<option value="pending_payment_confirmation"' + (o.status === 'pending_payment_confirmation' ? ' selected' : '') + '>pending_payment_confirmation</option>'
            +   '<option value="payment_confirmed"' + (o.status === 'payment_confirmed' ? ' selected' : '') + '>payment_confirmed</option>'
            +   '<option value="packed"' + (o.status === 'packed' ? ' selected' : '') + '>packed</option>'
            +   '<option value="shipped"' + (o.status === 'shipped' ? ' selected' : '') + '>shipped</option>'
            +   '<option value="delivered"' + (o.status === 'delivered' ? ' selected' : '') + '>delivered</option>'
            +   '<option value="cancelled"' + (o.status === 'cancelled' ? ' selected' : '') + '>cancelled</option>'
            + '</select>'
            + '</td>'
            + '<td>' + formatDate(o.created_at) + '</td>'
            + '<td><button class="btn btn-sm btn-outline-dark view-order" data-id="' + o.id + '">Items</button></td>'
            + '<td><button class="btn btn-sm btn-dark update-order" data-id="' + o.id + '">Update</button></td>'
            + '<td><button class="btn btn-sm btn-danger delete-order" data-id="' + o.id + '">Delete</button></td>'
            + '</tr>';
          $tbody.append(row);
        });
      });
  }

  function loadProducts() {
    apiRequest("GET", "/admin/products")
      .done(function (resp) {
        var $tbody = $("#productsTable tbody");
        $tbody.empty();
        if (!resp || !resp.success || !resp.products) return;
        resp.products.forEach(function (p) {
          var img = normalizeImageUrl(p.image) || "assets/images/men-01.jpg";
          var row = ''
            + '<tr>'
            + '<td>' + p.id + '</td>'
            + '<td><input class="form-control product-name" data-id="' + p.id + '" value="' + (p.name || '') + '"></td>'
            + '<td><input type="number" class="form-control product-price" data-id="' + p.id + '" value="' + (p.price || 0) + '"></td>'
            + '<td><input type="number" class="form-control product-stock" data-id="' + p.id + '" value="' + (p.stock || 0) + '"></td>'
            + '<td><select class="form-control product-active" data-id="' + p.id + '">'
            +   '<option value="1"' + (p.is_active ? ' selected' : '') + '>Yes</option>'
            +   '<option value="0"' + (!p.is_active ? ' selected' : '') + '>No</option>'
            + '</select></td>'
            + '<td><select class="form-control product-category" data-id="' + p.id + '">'
            +   '<option value="tshirts"' + (p.category === 'tshirts' ? ' selected' : '') + '>T-shirts</option>'
            +   '<option value="hoodies"' + (p.category === 'hoodies' ? ' selected' : '') + '>Hoodies</option>'
            + '</select></td>'
            + '<td>'
            +   '<div style="display:flex;align-items:center;gap:8px;">'
            +     '<img src="' + img + '" alt="" style="width:46px;height:46px;object-fit:cover;border-radius:6px;border:1px solid #eee;">'
            +     '<div>'
            +   '<input type="file" class="form-control product-image" data-id="' + p.id + '" accept="image/*">'
            +   '<button class="btn btn-sm btn-dark upload-image" data-id="' + p.id + '" style="margin-top:6px;">Upload</button>'
            +     '</div>'
            +   '</div>'
            + '</td>'
            + '<td><button class="btn btn-sm btn-dark update-product" data-id="' + p.id + '">Update</button></td>'
            + '<td><button class="btn btn-sm btn-danger delete-product" data-id="' + p.id + '">Delete</button></td>'
            + '</tr>';
          $tbody.append(row);
        });
      });
  }

  function loadUsers() {
    apiRequest("GET", "/admin/users")
      .done(function (resp) {
        var $tbody = $("#usersTable tbody");
        $tbody.empty();
        if (!resp || !resp.success || !resp.users) return;
        resp.users.forEach(function (u) {
          var name = (u.first_name || "") + " " + (u.last_name || "");
          var row = ''
            + '<tr>'
            + '<td>' + u.id + '</td>'
            + '<td>' + name.trim() + '</td>'
            + '<td>' + (u.email || '') + '</td>'
            + '<td>' + (u.phone || '') + '</td>'
            + '<td><select class="form-control user-admin" data-id="' + u.id + '">'
            +   '<option value="false"' + (!u.is_admin ? ' selected' : '') + '>No</option>'
            +   '<option value="true"' + (u.is_admin ? ' selected' : '') + '>Yes</option>'
            + '</select></td>'
            + '<td><button class="btn btn-sm btn-dark update-user" data-id="' + u.id + '">Update</button></td>'
            + '<td><button class="btn btn-sm btn-danger delete-user" data-id="' + u.id + '">Delete</button></td>'
            + '</tr>';
          $tbody.append(row);
        });
      });
  }


  function showOrderDetailModal(order) {
    $(".modal-backdrop").remove();
    $("body").removeClass("modal-open");
    var $overlay = $("#adminOrderOverlay");
    var $modal = $("#adminOrderModal");
    if ($overlay.length === 0 || $modal.length === 0) {
      $("body").append(
        '<div id="adminOrderOverlay" class="admin-order-overlay"></div>'
        + '<div id="adminOrderModal" class="admin-order-modal">'
        + '  <div class="admin-order-head">'
        + '    <div class="admin-order-title" id="adminOrderTitle">Order</div>'
        + '    <button type="button" class="admin-order-close" id="adminOrderClose">&times;</button>'
        + '  </div>'
        + '  <div class="admin-order-body" id="adminOrderBody"></div>'
        + '</div>'
      );
      $overlay = $("#adminOrderOverlay");
      $modal = $("#adminOrderModal");
    }

    $("#adminOrderTitle").text("Order #" + order.id);
    var $body = $("#adminOrderBody");
    $body.empty();

    $body.append('<div class="admin-order-address"><strong>Ship to:</strong> ' + (order.address || '-') + '</div>');

    if (order.items && order.items.length) {
      order.items.forEach(function (it) {
        var img = normalizeImageUrl(it.image) || "assets/images/men-01.jpg";
        var row = ''
          + '<div class="admin-order-row">'
          + '  <img src="' + img + '" alt="">'
          + '  <div class="admin-order-info">'
          + '    <div class="admin-order-name">' + (it.name || 'Item') + '</div>'
          + '    <div class="admin-order-meta">Qty: ' + it.qty + ' • ' + it.price + '</div>'
          + '  </div>'
          + '  <div class="admin-order-subtotal">' + it.subtotal + '</div>'
          + '</div>';
        $body.append(row);
      });
    } else {
      $body.html('<div class="text-muted">No items found.</div>');
    }

    $overlay.addClass("open");
    $modal.addClass("open");

    var close = function () {
      $overlay.removeClass("open");
      $modal.removeClass("open");
      $("#adminOrderClose").off("click");
      $overlay.off("click");
    };

    $("#adminOrderClose").on("click", function () {
      close();
    });
    $overlay.on("click", function () {
      close();
    });
  }

  $(function () {
    ensureAdmin();

    $("#adminLoginForm").on("submit", function (e) {
      e.preventDefault();
      var email = $('#adminLoginForm [name="email"]').val().trim();
      var password = $('#adminLoginForm [name="password"]').val();
      apiRequest("POST", "/auth/login", { email: email, password: password })
        .done(function (resp) {
          if (resp && resp.success) {
            setToken(resp.token);
            setUser(resp.user);
            ensureAdmin();
          } else {
            alert("Login failed.");
          }
        })
        .fail(function () {
          alert("Login failed.");
        });
    });

    $("#adminLogout").on("click", function () {
      apiRequest("POST", "/auth/logout", {})
        .always(function () {
          setToken("");
          setUser(null);
          showAdmin(false);
          window.location.href = "index.html";
        });
    });

    $("#productCreateForm").on("submit", function (e) {
      e.preventDefault();
      var file = $('#productCreateForm [name="image_file"]')[0].files[0];
      var payload = {
        name: $('#productCreateForm [name="name"]').val().trim(),
        price: parseInt($('#productCreateForm [name="price"]').val(), 10),
        stock: parseInt($('#productCreateForm [name="stock"]').val(), 10) || 0,
        category: $('#productCreateForm [name="category"]').val(),
        is_active: $('#productCreateForm [name="is_active"]').val() === "1"
      };
      if (!payload.category) {
        alert("Please select a category.");
        return;
      }
      apiRequest("POST", "/admin/products", payload)
        .done(function (resp) {
          if (resp && resp.success) {
            var id = resp.product.id;
            uploadProductImage(id, file).always(function () {
              $("#productCreateForm")[0].reset();
              loadProducts();
            });
          }
        });
    });

    $(document).on("click", ".update-product", function () {
      var id = $(this).data("id");
      var payload = {
        name: $('.product-name[data-id="' + id + '"]').val().trim(),
        price: parseInt($('.product-price[data-id="' + id + '"]').val(), 10),
        stock: parseInt($('.product-stock[data-id="' + id + '"]').val(), 10) || 0,
        is_active: $('.product-active[data-id="' + id + '"]').val() === "1",
        category: $('.product-category[data-id="' + id + '"]').val()
      };
      apiRequest("PATCH", "/admin/products/" + id, payload)
        .done(function () { loadProducts(); });
    });

    $(document).on("click", ".upload-image", function () {
      var id = $(this).data("id");
      var file = $('.product-image[data-id="' + id + '"]')[0].files[0];
      if (!file) return;
      uploadProductImage(id, file).always(function () { loadProducts(); });
    });

    $(document).on("click", ".delete-product", function () {
      var id = $(this).data("id");
      if (!confirm("Delete this product?")) return;
      apiRequest("DELETE", "/admin/products/" + id)
        .done(function () { loadProducts(); });
    });

    $(document).on("click", ".update-user", function () {
      var id = $(this).data("id");
      var isAdmin = $('.user-admin[data-id="' + id + '"]').val() === "true";
      apiRequest("PATCH", "/admin/users/" + id, { is_admin: isAdmin })
        .done(function () { loadUsers(); });
    });

    $(document).on("click", ".delete-user", function () {
      var id = $(this).data("id");
      if (!confirm("Delete this user?")) return;
      apiRequest("DELETE", "/admin/users/" + id)
        .done(function () { loadUsers(); });
    });

    $(document).on("click", ".update-order", function () {
      var id = $(this).data("id");
      var status = $('.order-status[data-id="' + id + '"]').val();
      apiRequest("PATCH", "/admin/orders/" + id + "/status", { status: status })
        .done(function () { loadOrders(); });
    });

    $(document).on("click", ".delete-order", function () {
      var id = $(this).data("id");
      if (!confirm("Delete this order?")) return;
      apiRequest("DELETE", "/admin/orders/" + id)
        .done(function () { loadOrders(); });
    });

    $(document).on("click", ".view-order", function () {
      var id = $(this).data("id");
      if (!id) return;
      apiRequest("GET", "/admin/orders/" + id)
        .done(function (resp) {
          if (!resp || !resp.success || !resp.order) return;
          showOrderDetailModal(resp.order);
        });
    });
  });
})(window.jQuery);
