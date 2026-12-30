// Star Team business card links - shared by every agent's card page.
// To change a button for everyone: edit the label or address below and save.
// Each line is: ['Button label', 'address after starteamrealestate.com/'],
var STAR_TEAM_LINKS = [
  ['Luxury & waterfront homes', [
    ['All Coastal NC Luxury Homes', 'coastal-nc-luxury-homes-for-sale/'],
    ['Crystal Coast Luxury Homes', 'crystal-coast-luxury-homes-for-sale/'],
    ['Wilmington Luxury & Oceanfront Homes', 'wilmington-luxury-homes-for-sale/'],
    ['Crystal Coast Homes for Sale', 'crystal-coast-residential-homes-for-sale/'],
    ['VIP Home Search', 'vip-home-search/']
  ]],
  ['Selling', [
    ["What's My Home Worth?", 'whats-my-home-worth/'],
    ['Luxury Home Marketing', 'luxury-home-marketing-crystal-coast/'],
    ['Comprehensive Selling Strategy', 'sell-your-coastal-north-carolina-home/']
  ]],
  ['Explore the coast', [
    ['Crystal Coast Communities', 'crystal-coast-communities/'],
    ['Wilmington Beach Communities', 'wilmington-communities/'],
    ['Live Beach Cams', 'coastal-nc-live-beach-cams/'],
    ['Blog & Market Insights', 'blog/']
  ]],
  ['Meet the team', [
    ['Meet the Team', 'about-us/'],
    ['Client Testimonials', 'testimonials/'],
    ['Contact Us', 'contact/']
  ]]
];

// Website links open straight to the page content (same as tapping
// "Skip to main content" on the website). Remove the line below to undo.
var STAR_TEAM_JUMP = '#page-container';
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('a[href^="https://starteamrealestate.com/"]').forEach(function (a) {
    if (STAR_TEAM_JUMP && a.href.indexOf('#') < 0) a.href = a.href + STAR_TEAM_JUMP;
  });
});
