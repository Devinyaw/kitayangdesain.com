/* Old article addresses: /blog-post.html?id=… → the article's own page */
(function () {
  var map = JSON.parse(document.getElementById('legacy-map').textContent);
  var id = new URLSearchParams(location.search).get('id');
  location.replace(Object.prototype.hasOwnProperty.call(map, id) ? map[id] : '/blog.html');
})();
