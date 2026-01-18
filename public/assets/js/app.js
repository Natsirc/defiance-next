/* global $ */
(function ($) {
  "use strict";

  var Defiance = window.Defiance || {};
  var API_BASE = window.DEFIANCE_API_BASE || "https://defiance-spring.onrender.com/api";
  var CART_KEY = "defiance_cart_id";
  var TOKEN_KEY = "defiance_auth_token";
  var USER_KEY = "defiance_user";
  var SHIPPING_FEE = 100;
  var pendingPayOrderId = null;
  var pendingPayTotal = 0;

  function getCartId() {
    var existing = localStorage.getItem(CART_KEY);
    if (existing) return existing;
    var id = "cart_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem(CART_KEY, id);
    return id;
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  function setToken(token) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  function setUser(user) {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch (e) {
      return null;
    }
  }

  function authHeaders() {
    var token = getToken();
    if (!token) return {};
    return { Authorization: "Bearer " + token };
  }

  function apiRequest(method, path, data, opts) {
    var headers = {};
    if (opts && opts.cart) {
      headers["X-Cart-Id"] = getCartId();
    }
    if (opts && opts.auth) {
      headers = $.extend(headers, authHeaders());
    }

    return $.ajax({
      url: API_BASE + path,
      method: method,
      data: data ? JSON.stringify(data) : null,
      contentType: "application/json",
      dataType: "json",
      headers: headers
    });
  }

  function formatPrice(value) {
    var num = parseInt(value, 10);
    if (isNaN(num)) num = 0;
    return "P" + num.toLocaleString("en-US");
  }

  function formatDate(value) {
    if (!value) return "";
    var d = new Date(value);
    if (isNaN(d.getTime())) return value;
    return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function normalizeImageUrl(url) {
    if (!url) return "";
    if (url.indexOf("http") === 0) return url;
    if (url.indexOf("/") === 0) {
      return API_BASE.replace(/\/api\/?$/, "") + url;
    }
    return url;
  }

  function inferCategory(product) {
    var c = (product.category || "").toLowerCase();
    if (c.indexOf("hood") !== -1) return "hoodies";
    if (c.indexOf("tshirt") !== -1 || c.indexOf("t-shirt") !== -1) return "tshirts";
    var name = (product.name || "").toLowerCase();
    if (name.indexOf("hoodie") !== -1) return "hoodies";
    return "tshirts";
  }

  function buildCarouselItem(p) {
    var name = (p.name || "").toLowerCase();
    var fallbackMap = {
      "urban mayhem": "assets/images/men-02.jpg",
      "lawless skate": "assets/images/men-03.jpg",
      "social uprising": "assets/images/men-04.jpg",
      "brown hoodie": "assets/images/kid-01.jpg",
      "gray hoodie": "assets/images/kid-02.jpg",
      "light blue hoodie": "assets/images/kid-03.jpg",
      "white hoodie": "assets/images/kid-04.jpg"
    };
    var image = normalizeImageUrl(p.image) || fallbackMap[name] || "assets/images/men-01.jpg";
    return ''
      + '<div class="item">'
      + '  <div class="thumb">'
      + '    <div class="hover-content">'
      + '      <ul>'
      + '        <li><a href="products.html"><i class="fa fa-eye"></i></a></li>'
      + '      </ul>'
      + '    </div>'
      + '    <img src="' + image + '" alt="' + (p.name || "Product") + '">'
      + '  </div>'
      + '  <div class="down-content">'
      + '    <h4>' + (p.name || "Product") + '</h4>'
      + '    <span>' + formatPrice(p.price) + '</span>'
      + '    <ul class="stars">'
      + '      <li><i class="fa fa-star"></i></li>'
      + '      <li><i class="fa fa-star"></i></li>'
      + '      <li><i class="fa fa-star"></i></li>'
      + '      <li><i class="fa fa-star"></i></li>'
      + '      <li><i class="fa fa-star"></i></li>'
      + '    </ul>'
      + '  </div>'
      + '</div>';
  }

  function rebuildCarousel($el, itemsHtml) {
    if (!$el || $el.length === 0) return;
    if ($el.hasClass("owl-loaded")) {
      $el.trigger("destroy.owl.carousel");
      $el.removeClass("owl-loaded");
      $el.find(".owl-stage-outer").children().unwrap();
      $el.find(".owl-stage").children().unwrap();
    }
    $el.html(itemsHtml);
    if ($.fn.owlCarousel) {
      $el.owlCarousel({
        items: 5,
        loop: true,
        dots: true,
        nav: true,
        margin: 30,
        responsive: {
          0: { items: 1 },
          600: { items: 2 },
          1000: { items: 3 }
        }
      });
    }
  }

  function loadHomeProducts() {
    var $men = $(".owl-men-item");
    var $kids = $(".owl-kid-item");
    if ($men.length === 0 && $kids.length === 0) return;

    apiRequest("GET", "/products")
      .done(function (resp) {
        if (!resp || !resp.success || !resp.products) return;
        var tshirts = [];
        var hoodies = [];
        resp.products.forEach(function (p) {
          var cat = inferCategory(p);
          if (cat === "hoodies") {
            hoodies.push(p);
          } else {
            tshirts.push(p);
          }
        });

        if ($men.length) {
          var menHtml = tshirts.map(buildCarouselItem).join("");
          rebuildCarousel($men, menHtml);
        }
        if ($kids.length) {
          var kidHtml = hoodies.map(buildCarouselItem).join("");
          rebuildCarousel($kids, kidHtml);
        }
      });
  }

  function showToast(msg, type) {
    var $toast = $("#defianceToast");
    if ($toast.length === 0) {
      $("body").append('<div id="defianceToast" class="defiance-toast"></div>');
      $toast = $("#defianceToast");
    }
    $toast.removeClass("ok err").addClass(type === "ok" ? "ok" : "err");
    $toast.text(msg).addClass("show");
    clearTimeout($toast.data("timer"));
    var timer = setTimeout(function () {
      $toast.removeClass("show");
    }, 2200);
    $toast.data("timer", timer);
  }

  function showConfirm(message, onConfirm) {
    var $overlay = $("#defianceConfirmOverlay");
    var $modal = $("#defianceConfirm");
    if ($overlay.length === 0 || $modal.length === 0) {
      $("body").append(
        '<div id="defianceConfirmOverlay" class="defiance-confirm-overlay"></div>'
        + '<div id="defianceConfirm" class="defiance-confirm">'
        + '  <div class="defiance-confirm-title">Confirm</div>'
        + '  <div class="defiance-confirm-msg" id="defianceConfirmMsg"></div>'
        + '  <div class="defiance-confirm-actions">'
        + '    <button type="button" class="defiance-confirm-btn cancel" id="defianceConfirmCancel">No</button>'
        + '    <button type="button" class="defiance-confirm-btn ok" id="defianceConfirmOk">Yes, cancel</button>'
        + '  </div>'
        + '</div>'
      );
      $overlay = $("#defianceConfirmOverlay");
      $modal = $("#defianceConfirm");
    }

    $("#defianceConfirmMsg").text(message || "Are you sure?");
    $overlay.addClass("open");
    $modal.addClass("open");

    var close = function () {
      $overlay.removeClass("open");
      $modal.removeClass("open");
      $("#defianceConfirmOk").off("click");
      $("#defianceConfirmCancel").off("click");
      $overlay.off("click");
    };

    $("#defianceConfirmOk").on("click", function () {
      close();
      if (typeof onConfirm === "function") onConfirm();
    });
    $("#defianceConfirmCancel").on("click", function () {
      close();
    });
    $overlay.on("click", function () {
      close();
    });
  }

  function showOrderSuccess(orderId, total, onClose) {
    var $overlay = $("#defianceSuccessOverlay");
    var $modal = $("#defianceSuccess");
    if ($overlay.length === 0 || $modal.length === 0) {
      $("body").append(
        '<div id="defianceSuccessOverlay" class="defiance-success-overlay"></div>'
        + '<div id="defianceSuccess" class="defiance-success">'
        + '  <div class="defiance-success-title">Receipt submitted</div>'
        + '  <div class="defiance-success-msg">We will verify your payment shortly.</div>'
        + '  <div class="defiance-success-actions">'
        + '    <button type="button" class="defiance-success-btn outline" id="defianceSuccessClose">Close</button>'
        + '    <button type="button" class="defiance-success-btn ok" id="defianceSuccessView">View orders</button>'
        + '  </div>'
        + '</div>'
      );
      $overlay = $("#defianceSuccessOverlay");
      $modal = $("#defianceSuccess");
    }

    var msg = "We will verify your payment shortly.";
    if (orderId && total) {
      msg = "Order #" + orderId + " received. Amount: " + formatPrice(total) + ". We will verify your payment shortly.";
    } else if (orderId) {
      msg = "Order #" + orderId + " received. We will verify your payment shortly.";
    }
    $("#defianceSuccess .defiance-success-msg").text(msg);

    $overlay.addClass("open");
    $modal.addClass("open");

    var close = function () {
      $overlay.removeClass("open");
      $modal.removeClass("open");
      $("#defianceSuccessClose").off("click");
      $("#defianceSuccessView").off("click");
      if (typeof onClose === "function") {
        onClose();
      }
    };

    $("#defianceSuccessClose").on("click", function () {
      close();
    });
    $("#defianceSuccessView").on("click", function () {
      close();
      $("#authModal").modal("show");
      switchAuthTab("orders");
      loadOrders();
    });
  }

  function showPaymentModal(orderId, total) {
    var $overlay = $("#defiancePayOverlay");
    var $modal = $("#defiancePay");
    if ($overlay.length === 0 || $modal.length === 0) {
      $("body").append(
        '<div id="defiancePayOverlay" class="defiance-pay-overlay"></div>'
        + '<div id="defiancePay" class="defiance-pay">'
        + '  <div class="defiance-pay-title">GCash Payment</div>'
        + '  <div class="defiance-pay-sub">Scan the QR and pay the exact amount.</div>'
        + '  <div class="defiance-pay-amount">Amount: <strong id="defiancePayAmount"></strong></div>'
        + '  <div class="defiance-pay-qr"><a href="assets/images/qr.jpg" target="_blank" rel="noopener"><img src="assets/images/qr.jpg" alt="GCash QR"></a></div>'
        + '  <div class="defiance-pay-hint">Click the QR to open it larger.</div>'
        + '  <div class="defiance-pay-upload">'
        + '    <label>Upload receipt (required)</label>'
        + '    <input type="file" id="defianceReceiptInput" accept="image/*">'
        + '    <div class="defiance-pay-error" id="defiancePayError" style="display:none;"></div>'
        + '  </div>'
        + '  <div class="defiance-pay-actions">'
        + '    <button type="button" class="defiance-pay-btn" id="defiancePaySubmit">Submit Receipt</button>'
        + '  </div>'
        + '</div>'
      );
      $overlay = $("#defiancePayOverlay");
      $modal = $("#defiancePay");
    }

    $("#defiancePayAmount").text(formatPrice(total || 0));
    $("#defiancePayError").hide().text("");
    $("#defianceReceiptInput").val("");

    $overlay.addClass("open");
    $modal.addClass("open");
    $("body").addClass("defiance-modal-open");
    pendingPayOrderId = orderId;
    pendingPayTotal = total || 0;
    $(document).off("click.defianceLock").on("click.defianceLock", function (e) {
      if (!$("body").hasClass("defiance-modal-open")) return;
      if ($(e.target).closest("#defiancePay, #defianceSuccess").length) return;
      e.preventDefault();
      e.stopPropagation();
    });
  }

  function forceShowAuthModal() {
    var $modal = $("#authModal");
    if ($modal.length === 0) return;
    $modal.modal("show");
    setTimeout(function () {
      if (!$modal.hasClass("show")) {
        $(".modal-backdrop").remove();
        $modal.addClass("show");
        $modal.css("display", "block");
        $modal.attr("aria-hidden", "false");
        $("body").addClass("modal-open");
        $("body").append('<div class="modal-backdrop fade show"></div>');
      }
    }, 60);
  }

  function openCart() {
    $("#cartDrawer").addClass("open");
    $("#cartOverlay").addClass("open");
    $("body").addClass("cart-open");
  }

  function closeCart() {
    $("#cartDrawer").removeClass("open");
    $("#cartOverlay").removeClass("open");
    $("body").removeClass("cart-open");
  }

  function renderCart(items, subtotal) {
    var $items = $("#cartItems");
    var $empty = $("#cartEmpty");
    var shipping = items && items.length > 0 ? SHIPPING_FEE : 0;
    var total = (subtotal || 0) + shipping;

    $("#cartSubtotal").text(formatPrice(subtotal || 0));
    $("#cartShipping").text(formatPrice(shipping));
    $("#cartTotal").text(formatPrice(total));

    if (!items || items.length === 0) {
      $empty.show();
      $items.hide().empty();
      return;
    }

    $empty.hide();
    $items.show().empty();

    items.forEach(function (item) {
      var img = normalizeImageUrl(item.image) || "assets/images/men-01.jpg";
      var displayName = item.name || item.product_name || item.title || ("Item " + item.product_id);
      var row = ''
        + '<div class="cart-item" data-product-id="' + item.product_id + '" style="padding:12px;border:1px solid rgba(0,0,0,.08);border-radius:14px;display:block;">'
        + '  <div style="display:flex;gap:12px;align-items:center;">'
        + '    <img src="' + img + '" alt="" style="width:54px;height:54px;object-fit:cover;border-radius:6px;border:1px solid #eee;">'
        + '    <div style="flex:1;min-width:0;">'
        + '      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:nowrap;">'
        + '        <div title="' + displayName + '" style="flex:1;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + displayName + '</div>'
        + '        <div style="flex:0 0 auto;color:#555;white-space:nowrap;">' + formatPrice(item.price) + '</div>'
        + '      </div>'
        + '    </div>'
        + '  </div>'
        + '  <div style="display:flex;gap:10px;align-items:center;justify-content:flex-end;margin-top:8px;">'
        + '    <input type="number" class="cart-qty" data-id="' + item.product_id + '" min="1" value="' + item.qty + '" style="width:70px;">'
        + '    <button class="cart-remove" data-id="' + item.product_id + '">Remove</button>'
        + '  </div>'
        + '  <div style="margin-top:6px;color:#555;">Subtotal: ' + formatPrice(item.subtotal) + '</div>'
        + '</div>';
      $items.append(row);
    });
  }

  function loadCart() {
    apiRequest("GET", "/cart", null, { cart: true })
      .done(function (resp) {
        if (!resp || !resp.success) {
          renderCart([], 0);
          return;
        }
        renderCart(resp.items || [], resp.total || 0);
      })
      .fail(function () {
        renderCart([], 0);
      });
  }

  function addToCart(productId, qty) {
    return apiRequest("POST", "/cart/add", { product_id: productId, qty: qty || 1 }, { cart: true })
      .done(function (resp) {
        if (resp && resp.success) {
          renderCart(resp.items || [], resp.total || 0);
          showToast("Added to cart", "ok");
          openCart();
        }
      });
  }

  function updateCart(productId, qty) {
    if (!qty || qty < 1) qty = 1;
    return apiRequest("POST", "/cart/update", { product_id: productId, qty: qty }, { cart: true })
      .done(function (resp) {
        if (resp && resp.success) {
          renderCart(resp.items || [], resp.total || 0);
        }
      });
  }

  function removeFromCart(productId) {
    return apiRequest("POST", "/cart/remove", { product_id: productId }, { cart: true })
      .done(function (resp) {
        if (resp && resp.success) {
          renderCart(resp.items || [], resp.total || 0);
        }
      });
  }

  function clearCart() {
    return apiRequest("POST", "/cart/clear", {}, { cart: true })
      .done(function (resp) {
        if (resp && resp.success) {
          renderCart([], 0);
        }
      });
  }

  function showCheckoutMsg(msg, ok) {
    var $box = $("#checkoutMsg");
    $box.text(msg).show();
    $box.css("color", ok ? "#1b7f3b" : "#b00020");
  }

  function checkout(payload) {
    return apiRequest("POST", "/checkout", payload, { cart: true, auth: true })
      .done(function (resp) {
        if (resp && resp.success) {
          showPaymentModal(resp.order_id, resp.total || 0);
          if ($("#checkoutForm").length) {
            $("#checkoutForm")[0].reset();
          }
          loadCart();
        } else {
          showCheckoutMsg((resp && resp.message) || "Checkout failed.", false);
        }
      })
      .fail(function (xhr) {
        var msg = "Checkout failed.";
        if (xhr.responseJSON && xhr.responseJSON.message) {
          msg = xhr.responseJSON.message;
        }
        showCheckoutMsg(msg, false);
      });
  }

  function syncUser() {
    var token = getToken();
    if (!token) {
      updateAuthUI(null);
      return;
    }
    apiRequest("GET", "/auth/me", null, { auth: true })
      .done(function (resp) {
        if (resp && resp.success) {
          setUser(resp.user);
          updateAuthUI(resp.user);
        } else {
          setToken("");
          setUser(null);
          updateAuthUI(null);
        }
      })
      .fail(function () {
        setToken("");
        setUser(null);
        updateAuthUI(null);
      });
  }

  function updateAuthUI(user) {
    var loggedIn = !!user;
    var $profileTab = $('.auth-tab[data-auth-tab="profile"]');
    var $ordersTab = $('.auth-tab[data-auth-tab="orders"]');
    var $signinTab = $('.auth-tab[data-auth-tab="signin"]');
    var $signupTab = $('.auth-tab[data-auth-tab="signup"]');
    var $adminLink = $("#adminLink");

    if (loggedIn) {
      $profileTab.show();
      $ordersTab.show();
      $signinTab.hide();
      $signupTab.hide();
      switchAuthTab("profile");
      fillProfileForm(user);
      if (user && user.is_admin) {
        $adminLink.show();
      } else {
        $adminLink.hide();
      }
    } else {
      $profileTab.hide();
      $ordersTab.hide();
      $signinTab.show();
      $signupTab.show();
      $adminLink.hide();
      switchAuthTab("signin");
    }
  }

  function switchAuthTab(tab) {
    $('.auth-tab').removeClass('active');
    $('.auth-tab[data-auth-tab="' + tab + '"]').addClass('active');

    $('.auth-pane').hide();
    $('#pane-' + tab).show();
    $('#authAlert').hide().removeClass('ok err').text('');

    if (tab === "orders") {
      loadOrders();
    }
  }

  function renderOrders(orders) {
    var $list = $("#ordersList");
    if (!orders || orders.length === 0) {
      $list.html('<div class="order-empty">No orders yet.</div>');
      return;
    }

    var html = "";
    orders.forEach(function (order) {
      var status = (order.status || "").toString();
      var statusLabel = status.replace(/_/g, " ");
      var canCancel = status.toLowerCase() === "pending_payment_confirmation";
      var receiptUrl = order.receipt_url || "";
      var itemsHtml = "";
      if (order.items && order.items.length) {
        order.items.forEach(function (item) {
          var img = normalizeImageUrl(item.image) || "assets/images/men-01.jpg";
          var name = item.name || "Item";
          itemsHtml += ''
            + '<div class="order-item">'
            + '  <img src="' + img + '" alt="">'
            + '  <div class="order-item-info">'
            + '    <div class="order-item-name">' + name + '</div>'
            + '    <div class="order-item-meta">Qty: ' + item.qty + ' • ' + formatPrice(item.price) + '</div>'
            + '  </div>'
            + '  <div class="order-item-subtotal">' + formatPrice(item.subtotal) + '</div>'
            + '</div>';
        });
      }

      html += ''
        + '<div class="order-card">'
        + '  <div class="order-head">'
        + '    <div>'
        + '      <div class="order-id">Order #' + order.id + '</div>'
        + '      <div class="order-date">' + formatDate(order.created_at) + '</div>'
        + '    </div>'
        + '    <div class="order-status">' + statusLabel + '</div>'
        + '  </div>'
        + (receiptUrl ? '  <div class="order-receipt"><a href="' + receiptUrl + '" target="_blank">View receipt</a></div>' : '')
        + (!receiptUrl && status.toLowerCase() === "pending_payment_confirmation" ? '  <div class="order-upload"><input type="file" class="order-receipt-input" data-id="' + order.id + '" accept="image/*"><button class="order-upload-btn" data-id="' + order.id + '">Upload receipt</button></div>' : '')
        + '  <div class="order-items">' + (itemsHtml || '<div class="order-empty">No items.</div>') + '</div>'
        + '  <div class="order-total">'
        + '    <div>Total: <strong>' + formatPrice(order.total) + '</strong></div>'
        + (canCancel ? '    <button class="order-cancel-btn" data-id="' + order.id + '">Cancel Order</button>' : '')
        + '  </div>'
        + '</div>';
    });

    $list.html(html);
  }

  function loadOrders() {
    var $list = $("#ordersList");
    if ($list.length === 0) return;
    $list.html('<div class="order-empty">Loading...</div>');
    apiRequest("GET", "/auth/orders", null, { auth: true })
      .done(function (resp) {
        if (resp && resp.success) {
          renderOrders(resp.orders || []);
        } else {
          renderOrders([]);
        }
      })
      .fail(function () {
        renderOrders([]);
      });
  }

  function showAuthAlert(msg, type) {
    var el = $('#authAlert');
    el.removeClass('ok err').addClass(type === 'ok' ? 'ok' : 'err');
    el.text(msg).show();
  }

  function fillProfileForm(user) {
    if (!user) return;
    $('#profileForm [name="first_name"]').val(user.first_name || "");
    $('#profileForm [name="middle_name"]').val(user.middle_name || "");
    $('#profileForm [name="last_name"]').val(user.last_name || "");
    $('#profileForm [name="phone"]').val(user.phone || "");
    $('#profileForm [name="address_line"]').val(user.address_line || "");
    $('#profileForm [name="barangay"]').val(user.barangay || "");
    $('#profileForm [name="city"]').val(user.city || "");
    $('#profileForm [name="province"]').val(user.province || "");
    $('#profileForm [name="postal_code"]').val(user.postal_code || "");

    $('#checkoutForm [name="full_name"]').val(
      (user.first_name || "") + " " + (user.last_name || "")
    );
    $('#checkoutForm [name="phone"]').val(user.phone || "");
    $('#checkoutForm [name="address_line"]').val(user.address_line || "");
    $('#checkoutForm [name="barangay"]').val(user.barangay || "");
    $('#checkoutForm [name="city"]').val(user.city || "");
    $('#checkoutForm [name="province"]').val(user.province || "");
    $('#checkoutForm [name="postal_code"]').val(user.postal_code || "");
  }

  Defiance.apiRequest = apiRequest;
  Defiance.addToCart = addToCart;
  Defiance.formatPrice = formatPrice;
  Defiance.normalizeImageUrl = normalizeImageUrl;

  $(function () {
    loadCart();
    syncUser();
    loadHomeProducts();

    $(document).on("click", "#openCart", function (e) {
      e.preventDefault();
      openCart();
      loadCart();
    });
    $(document).on("click", "#closeCart, #cartOverlay", function () {
      closeCart();
    });
    $(document).on("click", "#continueShopping", function () {
      closeCart();
    });
    $(document).on("keydown", function (e) {
      if (e.key === "Escape") closeCart();
    });

    $(document).on("click", ".auth-tab", function () {
      switchAuthTab($(this).data("auth-tab"));
    });

    $(document).on("click", ".auth-eye", function () {
      var input = $(this).closest(".auth-pass").find("input");
      input.attr("type", input.attr("type") === "password" ? "text" : "password");
    });

    $("#openAuth").on("click", function (e) {
      e.preventDefault();
      closeCart();
      $("#authModal").modal("show");
    });

    $(document).on("click", ".auth-close", function () {
      $("#authModal").modal("hide");
      $(".modal-backdrop").remove();
      $("body").removeClass("modal-open");
      $("#authModal").removeClass("show").css("display", "none");
    });

    $("#signinForm").on("submit", function (e) {
      e.preventDefault();
      var email = $('#signinForm [name="email"]').val().trim();
      var password = $('#signinForm [name="password"]').val();
      if (!email || !password) {
        showAuthAlert("Enter email and password.", "err");
        return;
      }

      apiRequest("POST", "/auth/login", { email: email, password: password })
        .done(function (resp) {
          if (!resp || !resp.success) {
            showAuthAlert("Login failed.", "err");
            return;
          }
          setToken(resp.token);
          setUser(resp.user);
          updateAuthUI(resp.user);
          $("#authModal").modal("hide");
          showToast("Login successful", "ok");
        })
        .fail(function (xhr) {
          var msg = (xhr.responseJSON && xhr.responseJSON.message) || "Login failed.";
          showAuthAlert(msg, "err");
        });
    });

    $("#signupForm").on("submit", function (e) {
      e.preventDefault();
      var payload = {
        first_name: $('#signupForm [name="first_name"]').val().trim(),
        middle_name: $('#signupForm [name="middle_name"]').val().trim(),
        last_name: $('#signupForm [name="last_name"]').val().trim(),
        phone: $('#signupForm [name="phone"]').val().trim(),
        email: $('#signupForm [name="email"]').val().trim(),
        password: $('#signupForm [name="password"]').val(),
        password_confirmation: $('#signupForm [name="password_confirmation"]').val()
      };

      if (!payload.first_name || !payload.middle_name || !payload.last_name || !payload.phone || !payload.email || !payload.password) {
        showAuthAlert("Please complete all fields.", "err");
        return;
      }

        apiRequest("POST", "/auth/register", payload)
          .done(function (resp) {
            if (!resp || !resp.success) {
              showAuthAlert("Registration failed.", "err");
              return;
            }
            $("#verifyBox").hide();
            $("#signupSubmitBtn").prop("disabled", true).text("Sign Up");
            $("#signupVerifyAction").show();
            $("#verifyEmail").text(payload.email);
            showAuthAlert("Sign up successful. Please verify your email address before continuing to log in.", "ok");
            showToast("Sign up successful. Check your email.", "ok");
          })
          .fail(function (xhr) {
            var msg = (xhr.responseJSON && xhr.responseJSON.message) || "Registration failed.";
            if (xhr.responseJSON && xhr.responseJSON.errors) {
              var firstKey = Object.keys(xhr.responseJSON.errors)[0];
              if (firstKey) {
              msg = xhr.responseJSON.errors[firstKey][0];
            }
          }
          showAuthAlert(msg, "err");
        });
    });

      $("#verifyBtn").on("click", function () {
        var email = $('#signupForm [name="email"]').val().trim();
        var token = $("#verifyCodeInput").val().trim();
      if (!email || !token) {
        showAuthAlert("Enter the verification code.", "err");
        return;
      }
      apiRequest("POST", "/auth/verify", { email: email, token: token })
        .done(function (resp) {
          if (!resp || !resp.success) {
            showAuthAlert("Verification failed.", "err");
            return;
          }
          showAuthAlert("Email verified. Please sign in.", "ok");
          showToast("Email verified. Please sign in.", "ok");
          $("#verifyBox").hide();
          $("#signupSubmitBtn").prop("disabled", false).text("Sign Up");
          switchAuthTab("signin");
        })
        .fail(function (xhr) {
          var msg = (xhr.responseJSON && xhr.responseJSON.message) || "Verification failed.";
          showAuthAlert(msg, "err");
        });
    });

    $("#verifiedBtn").on("click", function () {
      $("#signupVerifyAction").hide();
      $("#signupSubmitBtn").prop("disabled", false).text("Sign Up");
      switchAuthTab("signin");
    });

    $("#resendCodeBtn").on("click", function () {
      var email = $('#signupForm [name="email"]').val().trim();
      if (!email) {
        showAuthAlert("Enter your email first.", "err");
        return;
      }
      apiRequest("POST", "/auth/resend", { email: email })
        .done(function () {
          showAuthAlert("Verification email sent.", "ok");
        })
        .fail(function () {
          showAuthAlert("Unable to resend code.", "err");
        });
    });

    $("#forgotLink").on("click", function (e) {
      e.preventDefault();
      switchAuthTab("forgot");
    });

    $("#forgotForm").on("submit", function (e) {
      e.preventDefault();
      var email = $('#forgotForm [name="email"]').val().trim();
      if (!email) {
        showAuthAlert("Enter your email.", "err");
        return;
      }
      apiRequest("POST", "/auth/password/forgot", { email: email })
        .done(function () {
          showAuthAlert("Reset code sent. Check your email.", "ok");
          $("#resetEmail").val(email);
        })
        .fail(function () {
          showAuthAlert("Unable to send reset code.", "err");
        });
    });

    $("#resetForm").on("submit", function (e) {
      e.preventDefault();
      var payload = {
        email: $('#resetForm [name="email"]').val().trim(),
        token: $('#resetForm [name="token"]').val().trim(),
        password: $('#resetForm [name="password"]').val(),
        password_confirmation: $('#resetForm [name="password_confirmation"]').val()
      };
      if (!payload.email || !payload.token || !payload.password) {
        showAuthAlert("Complete the reset form.", "err");
        return;
      }
      apiRequest("POST", "/auth/password/reset", payload)
        .done(function (resp) {
          if (resp && resp.success) {
            showAuthAlert("Password reset. Please sign in.", "ok");
            switchAuthTab("signin");
          } else {
            showAuthAlert("Reset failed.", "err");
          }
        })
        .fail(function (xhr) {
          var msg = (xhr.responseJSON && xhr.responseJSON.message) || "Reset failed.";
          showAuthAlert(msg, "err");
        });
    });

    $("#profileForm").on("submit", function (e) {
      e.preventDefault();
      var payload = {
        first_name: $('#profileForm [name="first_name"]').val().trim(),
        middle_name: $('#profileForm [name="middle_name"]').val().trim(),
        last_name: $('#profileForm [name="last_name"]').val().trim(),
        phone: $('#profileForm [name="phone"]').val().trim(),
        address_line: $('#profileForm [name="address_line"]').val().trim(),
        barangay: $('#profileForm [name="barangay"]').val().trim(),
        city: $('#profileForm [name="city"]').val().trim(),
        province: $('#profileForm [name="province"]').val().trim(),
        postal_code: $('#profileForm [name="postal_code"]').val().trim()
      };
      apiRequest("PATCH", "/auth/profile", payload, { auth: true })
        .done(function (resp) {
          if (resp && resp.success) {
            setUser(resp.user);
            fillProfileForm(resp.user);
            showAuthAlert("Profile updated.", "ok");
          } else {
            showAuthAlert("Update failed.", "err");
          }
        })
        .fail(function () {
          showAuthAlert("Update failed.", "err");
        });
    });

    $("#logoutBtn").on("click", function () {
      apiRequest("POST", "/auth/logout", {}, { auth: true })
        .always(function () {
          setToken("");
          setUser(null);
          updateAuthUI(null);
          $("#authModal").modal("hide");
          showToast("Logged out", "ok");
        });
    });

    $(document).on("change", ".cart-qty", function () {
      var id = parseInt($(this).data("id"), 10);
      var qty = parseInt($(this).val(), 10);
      if (id) updateCart(id, qty);
    });

    $(document).on("click", ".cart-remove", function () {
      var id = parseInt($(this).data("id"), 10);
      if (id) removeFromCart(id);
    });

    $(document).on("click", "#clearCartBtn", function () {
      clearCart();
    });

    $(document).on("click", "#defiancePaySubmit", function (e) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (!pendingPayOrderId) {
        $("#defiancePayError").text("Missing order. Please try checkout again.").show();
        return;
      }

      var file = $("#defianceReceiptInput")[0] && $("#defianceReceiptInput")[0].files[0];
      if (!file) {
        $("#defiancePayError").text("Please attach your receipt.").show();
        return;
      }

      var $overlay = $("#defiancePayOverlay");
      var $modal = $("#defiancePay");
      $("#defiancePaySubmit").prop("disabled", true).text("Uploading...");

      var token = getToken();
      var headers = {};
      if (token) headers.Authorization = "Bearer " + token;

      var form = new FormData();
      form.append("receipt", file);

      $.ajax({
        url: API_BASE + "/auth/orders/" + pendingPayOrderId + "/receipt",
        method: "POST",
        data: form,
        processData: false,
        contentType: false,
        headers: headers
      })
        .done(function (resp) {
          if (resp && resp.success) {
            var scrollY = window.pageYOffset || 0;
            if (window.history && history.replaceState) {
              history.replaceState(null, document.title, window.location.pathname + window.location.search);
            }
            showToast("Receipt submitted. We'll verify your payment shortly.", "ok");
            setTimeout(function () {
              $overlay.removeClass("open");
              $modal.removeClass("open");
              $("body").removeClass("defiance-modal-open");
              $(document).off("click.defianceLock");
              window.scrollTo(0, scrollY);
              forceShowAuthModal();
              switchAuthTab("orders");
              loadOrders();
            }, 180);
          } else {
            $("#defiancePayError").text("Upload failed. Try again.").show();
          }
        })
        .fail(function (xhr) {
          var msg = (xhr.responseJSON && xhr.responseJSON.message) || "Upload failed. Try again.";
          $("#defiancePayError").text(msg).show();
        })
        .always(function () {
          $("#defiancePaySubmit").prop("disabled", false).text("Submit Receipt");
        });
    });

    $(document).on("click", ".order-cancel-btn", function () {
      var id = $(this).data("id");
      if (!id) return;
      showConfirm("Cancel this order? This can’t be undone.", function () {
        apiRequest("PATCH", "/auth/orders/" + id + "/cancel", {}, { auth: true })
          .done(function (resp) {
            if (resp && resp.success) {
              showToast("Order cancelled.", "ok");
              loadOrders();
            } else {
              showToast("Unable to cancel order.", "err");
            }
          })
          .fail(function (xhr) {
            var msg = (xhr.responseJSON && xhr.responseJSON.message) || "Unable to cancel order.";
            showToast(msg, "err");
          });
      });
    });

    $("#checkoutForm").on("submit", function (e) {
      e.preventDefault();
      return false;
    });

    $("#placeOrderBtn").on("click", function () {
      var user = getUser();
      if (!user) {
        showCheckoutMsg("Please sign in before checkout.", false);
        $("#authModal").modal("show");
        switchAuthTab("signin");
        return;
      }

        var payload = {
          full_name: (user.first_name || "") + " " + (user.last_name || ""),
          phone: (user.phone || "").trim(),
          address_line: (user.address_line || "").trim(),
          barangay: (user.barangay || "").trim(),
          city: (user.city || "").trim(),
          province: (user.province || "").trim(),
          postal_code: (user.postal_code || "").trim(),
          payment_method: "gcash"
        };

      if (!payload.full_name.trim() || !payload.phone || !payload.address_line || !payload.barangay || !payload.city || !payload.province || !payload.postal_code) {
        showCheckoutMsg("Please complete your address in Profile.", false);
        $("#authModal").modal("show");
        switchAuthTab("profile");
        return;
      }

      checkout(payload);
    });


    $("#contact-form").on("submit", function (e) {
      e.preventDefault();
      var payload = {
        name: $('#contact-name').val().trim(),
        email: $('#contact-email').val().trim(),
        subject: $('#contact-subject').val().trim(),
        message: $('#contact-message').val().trim()
      };
      if (!payload.name || !payload.email || !payload.message) {
        showToast("Please complete the contact form.", "err");
        return;
      }
      apiRequest("POST", "/contact", payload)
        .done(function (resp) {
          if (resp && resp.success) {
            showToast("Message sent.", "ok");
            $("#contact-form")[0].reset();
          } else {
            showToast("Message failed.", "err");
          }
        })
        .fail(function () {
          showToast("Message failed.", "err");
        });
    });

    $(document).on("click", ".order-upload-btn", function () {
      var id = $(this).data("id");
      if (!id) return;
      var file = $('.order-receipt-input[data-id="' + id + '"]')[0].files[0];
      if (!file) {
        showToast("Please attach your receipt.", "err");
        return;
      }
      var token = getToken();
      var headers = {};
      if (token) headers.Authorization = "Bearer " + token;

      var form = new FormData();
      form.append("receipt", file);

      $.ajax({
        url: API_BASE + "/auth/orders/" + id + "/receipt",
        method: "POST",
        data: form,
        processData: false,
        contentType: false,
        headers: headers
      })
        .done(function (resp) {
          if (resp && resp.success) {
            showToast("Receipt uploaded.", "ok");
            loadOrders();
          } else {
            showToast("Upload failed.", "err");
          }
        })
        .fail(function (xhr) {
          var msg = (xhr.responseJSON && xhr.responseJSON.message) || "Upload failed.";
          showToast(msg, "err");
        });
    });
  
    function openSizingOverlay() {
      $("#sizingOverlay").addClass("open");
    }

    function closeSizingOverlay() {
      $("#sizingOverlay").removeClass("open");
    }

    $(document).on("click", ".open-sizing", function (e) {
      e.preventDefault();
      openSizingOverlay();
    });

    $(document).on("click", "#sizingOverlay", function (e) {
      if ($(e.target).is("#sizingOverlay")) closeSizingOverlay();
    });

    $(document).on("click", ".sizing-close", function () {
      closeSizingOverlay();
    });

    $(document).on("click", ".sizing-dialog", function (e) {
      e.stopPropagation();
    });
  });

  window.Defiance = Defiance;
})(window.jQuery);

