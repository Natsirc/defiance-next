/* global $ */
(function ($) {
  "use strict";

  var allProducts = [];
  var activeCategory = "all";

  function inferCategory(product) {
    var c = (product.category || "").toLowerCase();
    if (c.indexOf("hood") !== -1) return "hoodies";
    if (c.indexOf("tshirt") !== -1 || c.indexOf("t-shirt") !== -1) return "tshirts";
    var name = (product.name || "").toLowerCase();
    if (name.indexOf("hoodie") !== -1) return "hoodies";
    return "tshirts";
  }

  function applyFilter() {
    var items = allProducts.slice();
    items.sort(function (a, b) {
      var order = { tshirts: 1, hoodies: 2 };
      return (order[inferCategory(a)] || 99) - (order[inferCategory(b)] || 99);
    });
    if (activeCategory !== "all") {
      items = items.filter(function (p) { return inferCategory(p) === activeCategory; });
    }
    renderProducts(items);
  }

  function renderProducts(products) {
    var $grid = $("#productsGrid");
    $grid.empty();

    if (!products || products.length === 0) {
      $grid.html('<div class="col-12"><p>No products found.</p></div>');
      return;
    }

    products.forEach(function (p) {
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
      var image = p.image || fallbackMap[name] || "assets/images/men-01.jpg";
      if (window.Defiance && typeof window.Defiance.normalizeImageUrl === "function") {
        image = window.Defiance.normalizeImageUrl(image) || image;
      }
      var html = ''
        + '<div class="col-lg-4">'
        + '  <div class="item">'
        + '    <div class="thumb">'
        + '      <div class="hover-content">'
        + '        <ul>'
        + '          <li><a href="#" class="add-to-cart" data-id="' + p.id + '"><i class="fa fa-shopping-cart"></i></a></li>'
        + '        </ul>'
        + '      </div>'
        + '      <img src="' + image + '" alt="' + (p.name || "Product") + '">'
        + '    </div>'
        + '    <div class="down-content">'
        + '      <h4>' + (p.name || "Product") + '</h4>'
        + '      <span>' + (window.Defiance ? window.Defiance.formatPrice(p.price) : p.price) + '</span>'
        + '    </div>'
        + '  </div>'
        + '</div>';
      $grid.append(html);
    });
  }

  function loadProducts() {
    var $grid = $("#productsGrid");
    if ($grid.length === 0 || !window.Defiance) return;

    $grid.html('<div class="col-12"><p>Loading products...</p></div>');
    window.Defiance.apiRequest("GET", "/products")
      .done(function (resp) {
        if (!resp || !resp.success) {
          $grid.html('<div class="col-12"><p>Failed to load products.</p></div>');
          return;
        }
        var products = resp.products || [];
        products = products.filter(function (p) { return p.is_active !== false; });
        allProducts = products;
        applyFilter();
      })
      .fail(function () {
        $grid.html('<div class="col-12"><p>Failed to load products.</p></div>');
      });
  }

  $(function () {
    loadProducts();

    $(document).on("click", "#productFilters .filter-btn", function () {
      $("#productFilters .filter-btn").removeClass("active");
      $(this).addClass("active");
      activeCategory = $(this).data("category") || "all";
      applyFilter();
    });

    $(document).on("click", ".add-to-cart", function (e) {
      e.preventDefault();
      var id = parseInt($(this).data("id"), 10);
      if (!id || !window.Defiance) return;
      window.Defiance.addToCart(id, 1);
    });
  });
})(window.jQuery);
