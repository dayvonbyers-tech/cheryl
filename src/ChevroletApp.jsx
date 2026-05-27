import { useState, useEffect } from "react";
import emailjs from "@emailjs/browser";

// ── EmailJS config ─────────────────────────────────────────────
// 1. Create a free account at https://www.emailjs.com
// 2. Add an Email Service (Gmail, Outlook, etc.) → copy the Service ID
// 3. Create an Email Template with these variables:
//      {{applicant_name}}, {{applicant_phone}}, {{trade}},
//      {{church_name}}, {{years_member}}, {{pastor_name}},
//      {{church_email}}, {{description}}
//    Copy the Template ID
// 4. Go to Account → API Keys → copy your Public Key
// 5. Replace the three placeholder strings below
const EJS_SERVICE_ID  = "YOUR_SERVICE_ID";
const EJS_TEMPLATE_ID = "YOUR_TEMPLATE_ID";
const EJS_PUBLIC_KEY  = "YOUR_PUBLIC_KEY";
// ──────────────────────────────────────────────────────────────

const vendors = [
  { id: 1, name: "David's Painting Co.", category: "Painter", church: "Grace Community Church", years: 3, rating: 4.9, reviews: 47, distance: 0.8, lat: 32, lng: -96, phone: "(214) 555-0182", verified: true, avatar: "🎨", about: "Interior & exterior painting. 15 years experience.", verificationBadge: "super_verified" },
  { id: 2, name: "Emmanuel Auto Repair", category: "Mechanic", church: "Cornerstone Baptist", years: 5, rating: 4.8, reviews: 89, distance: 1.2, lat: 33, lng: -97, phone: "(214) 555-0247", verified: true, avatar: "🔧", about: "Full-service auto repair. Family owned since 2010.", verificationBadge: "platform_verified" },
  { id: 3, name: "Solomon's Landscaping", category: "Landscaper", church: "New Life Fellowship", years: 2, rating: 4.7, reviews: 34, distance: 2.1, lat: 31, lng: -95, phone: "(214) 555-0391", verified: true, avatar: "🌿", about: "Lawn care, planting, and outdoor beautification.", verificationBadge: "community_vouched" },
  { id: 4, name: "Peter's Tile & Flooring", category: "Tile & Flooring", church: "Faith Temple Church", years: 4, rating: 5.0, reviews: 62, distance: 0.5, lat: 32.5, lng: -96.5, phone: "(214) 555-0448", verified: true, avatar: "🏠", about: "Kitchen, bath, and floor tile installation.", verificationBadge: "super_verified" },
  { id: 5, name: "Noah's Plumbing", category: "Plumber", church: "Harvest Church", years: 6, rating: 4.9, reviews: 103, distance: 1.8, lat: 32.2, lng: -96.8, phone: "(214) 555-0512", verified: true, avatar: "🚿", about: "Residential & commercial plumbing. 24/7 emergency.", verificationBadge: "super_verified" },
  { id: 6, name: "Ruth's House Cleaning", category: "Cleaning", church: "Grace Community Church", years: 3, rating: 4.8, reviews: 78, distance: 3.0, lat: 31.8, lng: -96.2, phone: "(214) 555-0623", verified: true, avatar: "✨", about: "Deep cleaning, move-in/move-out, weekly service.", verificationBadge: "platform_verified" },
  { id: 7, name: "Caleb's Electrical", category: "Electrician", church: "Cornerstone Baptist", years: 7, rating: 4.9, reviews: 55, distance: 2.4, lat: 32.8, lng: -97.2, phone: "(214) 555-0734", verified: true, avatar: "⚡", about: "Licensed electrician. Installations, repairs, upgrades.", verificationBadge: "super_verified" },
  { id: 8, name: "Miriam's Catering", category: "Catering", church: "New Life Fellowship", years: 2, rating: 4.6, reviews: 29, distance: 4.5, lat: 31.5, lng: -95.8, phone: "(214) 555-0845", verified: true, avatar: "🍽️", about: "Christian events catering. Southern home cooking.", verificationBadge: "community_vouched" },
];

const categories = ["All", "Painter", "Mechanic", "Landscaper", "Tile & Flooring", "Plumber", "Cleaning", "Electrician", "Catering", "HVAC", "Handyman", "Roofing", "Carpentry", "Pest Control"];

const categoryColors = {
  "Painter":        { bg: "#ede9fe", color: "#6d28d9" },
  "Mechanic":       { bg: "#fef3c7", color: "#92400e" },
  "Landscaper":     { bg: "#fce7f3", color: "#9d174d" },
  "Tile & Flooring":{ bg: "#dbeafe", color: "#1e40af" },
  "Plumber":        { bg: "#cffafe", color: "#0e7490" },
  "Cleaning":       { bg: "#fdf4ff", color: "#a21caf" },
  "Electrician":    { bg: "#fef9c3", color: "#854d0e" },
  "Catering":       { bg: "#ffedd5", color: "#9a3412" },
  "HVAC":           { bg: "#e0f2fe", color: "#0369a1" },
  "Handyman":       { bg: "#f0fdf4", color: "#166534" },
  "Roofing":        { bg: "#fef2f2", color: "#991b1b" },
  "Carpentry":      { bg: "#fdf6ec", color: "#7c2d12" },
  "Pest Control":   { bg: "#f7fee7", color: "#3f6212" },
};

const C = {
  bg:        "#f5f3ff",    // soft lavender background
  surface:   "#ffffff",
  dark:      "#1e0a38",    // deep royal purple-black
  primary:   "#6d28d9",    // royal purple
  primaryMid:"#7c3aed",    // vibrant purple
  gold:      "#d97706",    // bold amber gold
  goldLight: "#fef3c7",    // light gold
  text:      "#1e0a38",    // deep purple-black text
  muted:     "#78716c",    // warm gray
  border:    "#ddd6fe",    // purple-tinted border
  green:     "#7c3aed",    // purple for verified / accent pills
  greenBg:   "#ede9fe",    // light purple background
};

const MAX_BIDS_PER_VENDOR = 3;
const MAX_VENDORS_PER_INDUSTRY = 50;

// ── Cherylé Trust Score (0–100) ──────────────────────
// Rewards vendors with high ratings, many reviews, church verification, and tenure.
function computeScore(vendor, allReviews = []) {
  const vendorReviews = allReviews.filter(r => r.vendorId === vendor.id && r.type === "ctv");
  const reviewCount   = vendorReviews.length > 0 ? vendorReviews.length : vendor.reviews;
  const avgRating     = vendorReviews.length > 0
    ? vendorReviews.reduce((s, r) => s + r.rating, 0) / vendorReviews.length
    : vendor.rating;

  const ratingPts  = (avgRating / 5) * 50;                                         // 0–50
  const reviewPts  = Math.min(Math.log10(reviewCount + 1) / Math.log10(110) * 25, 25); // 0–25 (log scale)
  const verifyPts  = vendor.verified ? 15 : 0;                                     // 0–15
  const yearsPts   = Math.min(vendor.years * 2, 10);                               // 0–10

  return Math.round(ratingPts + reviewPts + verifyPts + yearsPts);
}

const SCORE_TIERS = [
  { min: 88, label: "Elite",      icon: "🏆", color: "#92400e", bg: "#fef3c7", border: "#fcd34d" },
  { min: 72, label: "Top Rated",  icon: "⭐", color: "#6d28d9", bg: "#ede9fe", border: "#c4b5fd" },
  { min: 58, label: "Rising",     icon: "🔼", color: "#1e40af", bg: "#dbeafe", border: "#93c5fd" },
  { min: 0,  label: "Standard",   icon: "🌱", color: "#78716c", bg: "#f5f5f4", border: "#e7e5e4" },
];

function getScoreTier(score) {
  return SCORE_TIERS.find(t => score >= t.min) || SCORE_TIERS[SCORE_TIERS.length - 1];
}

// ── Customer Trust Score (0–100) ──────────────────────────
// Text review = weight 1, photo = 1.5, video = 2.0
const REVIEW_WEIGHT = { text: 1, photo: 1.5, video: 2 };

function computeCustomerScore(customerName, allReviews = []) {
  const crs = allReviews.filter(r => r.type === "vtc" && r.customerName === customerName);
  if (crs.length === 0) return 50; // new customer starts at 50
  const totalWeight = crs.reduce((s, r) => s + (REVIEW_WEIGHT[r.mediaType] || 1), 0);
  const avgRating   = crs.reduce((s, r) => s + r.rating * (REVIEW_WEIGHT[r.mediaType] || 1), 0) / totalWeight;
  const ratingPts   = (avgRating / 5) * 60;
  const reviewPts   = Math.min(Math.log10(totalWeight + 1) / Math.log10(20) * 25, 25);
  const verifyPts   = 15; // all registered customers get verified pts
  return Math.round(Math.min(ratingPts + reviewPts + verifyPts, 100));
}

const CUSTOMER_SCORE_TIERS = [
  { min: 88, label: "Trusted Client",  icon: "🌟", color: "#92400e", bg: "#fef3c7", border: "#fcd34d" },
  { min: 72, label: "Reliable Client", icon: "👍", color: "#6d28d9", bg: "#ede9fe", border: "#c4b5fd" },
  { min: 55, label: "Good Standing",   icon: "✅", color: "#1e40af", bg: "#dbeafe", border: "#93c5fd" },
  { min: 0,  label: "New Member",      icon: "🌱", color: "#78716c", bg: "#f5f5f4", border: "#e7e5e4" },
];

function getCustomerScoreTier(score) {
  return CUSTOMER_SCORE_TIERS.find(t => score >= t.min) || CUSTOMER_SCORE_TIERS[CUSTOMER_SCORE_TIERS.length - 1];
}

// ── Vendor Verification Badges ────────────────────────────
const VERIFICATION_BADGES = {
  super_verified:    { label: "Super Verified",       icon: "🌟", color: "#92400e", bg: "#fef3c7", border: "#fcd34d", desc: "Licensed, insured & church-vouched — highest trust level on the platform" },
  platform_verified: { label: "Platform Verified",    icon: "✅", color: "#166534", bg: "#f0fdf4", border: "#86efac", desc: "Licensed & insured — credentials reviewed and approved by Cherylé" },
  community_vouched: { label: "Community Vouched",    icon: "🤝", color: "#1e40af", bg: "#dbeafe", border: "#93c5fd", desc: "Church-vouched — character and skill verified by their faith community" },
  pending:           { label: "Review Pending",       icon: "⏳", color: "#d97706", bg: "#fffbeb", border: "#fde68a", desc: "Documents submitted and under review by the Cherylé team" },
  unverified:        { label: "Documents Needed",     icon: "⚠️", color: "#b91c1c", bg: "#fef2f2", border: "#fecaca", desc: "Upload required documents to activate your listing" },
};

// Docs every vendor needs regardless of trade or state
const UNIVERSAL_DOCS = [
  { id: "liability_ins", label: "General Liability Insurance",     note: "Certificate of Insurance required · min. $300,000 coverage" },
  { id: "business_lic",  label: "Business License / Registration", note: "City, county, or state-issued business license or DBA" },
];

// Church Voucher track — alternative path to Community Vouched status
const CHURCH_VOUCHER_DOCS = [
  { id: "church_voucher",    label: "Pastor's Voucher Letter",       note: "Signed letter on church letterhead verifying your character & trade skill" },
  { id: "church_membership", label: "Church Membership Verification", note: "Membership card, directory listing, or letter from church office" },
];

// State + trade specific license/permit requirements
const STATE_TRADE_DOCS = {
  Electrician: {
    TX: [{ id: "state_license", label: "TDLR Electrical Contractor License",          note: "Texas Dept. of Licensing & Regulation (tdlr.texas.gov)" }],
    CA: [{ id: "state_license", label: "C-10 Electrical Contractor License (CSLB)",   note: "CA Contractors State License Board (cslb.ca.gov)" }],
    FL: [{ id: "state_license", label: "Electrical Contractor License (DBPR)",        note: "FL Dept. of Business & Professional Regulation (myfloridalicense.com)" }],
    GA: [{ id: "state_license", label: "Georgia Electrical Contractor License",       note: "GA State Licensing Board for Residential & General Contractors" }],
    NC: [{ id: "state_license", label: "NC Electrical Contractor License",            note: "NC State Board of Examiners of Electrical Contractors" }],
    NY: [{ id: "state_license", label: "NY Master Electrician License",              note: "NYC Dept. of Buildings or county-issued master electrician license" }],
    IL: [{ id: "state_license", label: "Illinois Electrical Contractor License",      note: "IL Commerce Commission — varies by municipality" }],
    OH: [{ id: "state_license", label: "Ohio Electrical Contractor License",          note: "Ohio Construction Industry Licensing Board (OCILB)" }],
    TN: [{ id: "state_license", label: "Tennessee Electrical Contractor License",     note: "TN Dept. of Commerce & Insurance" }],
    AL: [{ id: "state_license", label: "Alabama Electrical Contractor License",       note: "AL Electrical Contractors Board" }],
    SC: [{ id: "state_license", label: "SC Electrical Contractor License",            note: "SC Contractor's Licensing Board" }],
    VA: [{ id: "state_license", label: "Virginia Electrical Contractor License",      note: "VA Dept. of Professional & Occupational Regulation (DPOR)" }],
  },
  Plumber: {
    TX: [{ id: "state_license", label: "TSBPE Master/Journeyman Plumber License",     note: "Texas State Board of Plumbing Examiners (tsbpe.texas.gov)" }],
    CA: [{ id: "state_license", label: "C-36 Plumbing Contractor License (CSLB)",     note: "CA Contractors State License Board (cslb.ca.gov)" }],
    FL: [{ id: "state_license", label: "Plumbing Contractor License (DBPR)",          note: "FL Dept. of Business & Professional Regulation" }],
    GA: [{ id: "state_license", label: "Georgia Plumbing Contractor License",         note: "GA State Construction Industry Licensing Board" }],
    NC: [{ id: "state_license", label: "NC Plumbing Contractor License",              note: "NC Plumbing, Heating & Fire Sprinkler Contractors Board" }],
    NY: [{ id: "state_license", label: "NY Master Plumber License",                  note: "NYC Dept. of Buildings or local municipality license" }],
    IL: [{ id: "state_license", label: "Illinois Plumber License",                   note: "IL Plumbing license required statewide (IDFPR)" }],
    OH: [{ id: "state_license", label: "Ohio Plumbing Contractor License",            note: "Ohio Construction Industry Licensing Board (OCILB)" }],
    TN: [{ id: "state_license", label: "Tennessee Plumbing Contractor License",       note: "TN Dept. of Commerce & Insurance" }],
    AL: [{ id: "state_license", label: "Alabama Plumbing Contractor License",         note: "AL Plumbers & Gas Fitters Examining Board" }],
    SC: [{ id: "state_license", label: "SC Mechanical Contractor License",            note: "SC Contractor's Licensing Board" }],
    VA: [{ id: "state_license", label: "Virginia Plumber / Tradesman License",        note: "VA Dept. of Professional & Occupational Regulation (DPOR)" }],
  },
  HVAC: {
    TX: [
      { id: "state_license", label: "TDLR HVAC Contractor License",                  note: "Texas Dept. of Licensing & Regulation (tdlr.texas.gov)" },
      { id: "epa_608",        label: "EPA 608 Certification",                         note: "Required federally for all refrigerant handling — any EPA-approved testing org" },
    ],
    CA: [
      { id: "state_license", label: "C-20 HVAC Contractor License (CSLB)",           note: "CA Contractors State License Board (cslb.ca.gov)" },
      { id: "epa_608",        label: "EPA 608 Certification",                         note: "Required federally for all refrigerant handling" },
    ],
    FL: [
      { id: "state_license", label: "Florida HVAC Contractor License (DBPR)",        note: "FL Dept. of Business & Professional Regulation" },
      { id: "epa_608",        label: "EPA 608 Certification",                         note: "Required federally for all refrigerant handling" },
    ],
    GA: [
      { id: "state_license", label: "Georgia HVAC Contractor License",               note: "GA State Construction Industry Licensing Board" },
      { id: "epa_608",        label: "EPA 608 Certification",                         note: "Required federally for all refrigerant handling" },
    ],
    NC: [
      { id: "state_license", label: "NC HVAC Contractor License",                    note: "NC HVAC Contractors Licensing Board (nchvaclb.com)" },
      { id: "epa_608",        label: "EPA 608 Certification",                         note: "Required federally for all refrigerant handling" },
    ],
    TN: [
      { id: "state_license", label: "Tennessee HVAC Contractor License",             note: "TN Dept. of Commerce & Insurance" },
      { id: "epa_608",        label: "EPA 608 Certification",                         note: "Required federally for all refrigerant handling" },
    ],
    AL: [
      { id: "state_license", label: "Alabama HVAC Contractor License",               note: "AL Licensing Board for General Contractors" },
      { id: "epa_608",        label: "EPA 608 Certification",                         note: "Required federally for all refrigerant handling" },
    ],
  },
  Painter: {
    TX: [{ id: "state_license", label: "Texas Business Registration / DBA",           note: "No state painting license required — county/city business license sufficient" }],
    CA: [{ id: "state_license", label: "C-33 Painting & Decorating Contractor License", note: "CA Contractors State License Board — required for jobs over $500" }],
    FL: [{ id: "state_license", label: "Florida Painting Contractor Registration",    note: "DBPR registration required for jobs over $1,000" }],
    GA: [{ id: "state_license", label: "Georgia Occupational Tax Certificate",        note: "County-issued business license — no separate painting license" }],
    NC: [{ id: "state_license", label: "NC General Contractor License (if over $30k)", note: "NC Licensing Board for General Contractors — license required over $30,000" }],
  },
  Landscaper: {
    TX: [{ id: "state_license", label: "Texas Business Registration",                 note: "TDA Nursery/Floral Registration also required if selling plants" }],
    CA: [{ id: "state_license", label: "C-27 Landscaping Contractor License (CSLB)",  note: "CA Contractors State License Board — required for jobs over $500" }],
    FL: [{ id: "state_license", label: "Florida Landscape Contractor License",        note: "DBPR/FDACS — separate pesticide applicator license if applying chemicals" }],
    GA: [{ id: "state_license", label: "Georgia Business License + Pesticide Cert",   note: "GA Dept. of Agriculture pesticide license required if applying chemicals" }],
  },
  "Tile & Flooring": {
    TX: [{ id: "state_license", label: "Texas Business Registration / DBA",           note: "No specific tile license — general contractor license for jobs over $50k" }],
    CA: [{ id: "state_license", label: "C-54 Tile (Ceramic & Mosaic) Contractor License", note: "CA Contractors State License Board (cslb.ca.gov)" }],
    FL: [{ id: "state_license", label: "Florida Tile & Marble Contractor License",    note: "FL Dept. of Business & Professional Regulation" }],
    GA: [{ id: "state_license", label: "Georgia Residential Contractor License",      note: "GA State Licensing Board — required for projects over $2,500" }],
  },
  Cleaning: {
    TX: [{ id: "state_license", label: "Texas Business Registration / DBA",           note: "No state cleaning license — city or county business license required" }],
    CA: [{ id: "state_license", label: "California Business License",                 note: "City or county issued — no state license required for general cleaning" }],
    FL: [{ id: "state_license", label: "Florida Business Registration (Sunbiz)",      note: "Register with FL Dept. of State Division of Corporations" }],
    GA: [{ id: "state_license", label: "Georgia Occupational Tax Certificate",        note: "County-issued business license" }],
  },
  Mechanic: {
    TX: [{ id: "state_license", label: "Texas Auto Repair Dealer Registration (TxDMV)", note: "Required for all automotive repair shops in Texas" }],
    CA: [{ id: "state_license", label: "California Auto Repair Dealer License (BAR)",  note: "CA Bureau of Automotive Repair — required statewide" }],
    FL: [{ id: "state_license", label: "Florida Motor Vehicle Repair License",         note: "FL Dept. of Agriculture & Consumer Services" }],
    GA: [{ id: "state_license", label: "Georgia Business License / Occupation Tax Cert", note: "Local occupation tax certificate — no separate state mechanic license" }],
  },
  Catering: {
    TX: [
      { id: "state_license", label: "Texas Food Handler Certification",              note: "DSHS-approved provider — required for all food handlers" },
      { id: "food_permit",    label: "Mobile Food Unit Permit or Catering Permit",    note: "Local health dept. — required per city/county" },
    ],
    CA: [
      { id: "state_license", label: "California Food Handler Card",                  note: "Required by CA Health & Safety Code § 113948" },
      { id: "food_permit",    label: "Catering Permit / Cottage Food Permit",         note: "County Health Dept. permit required" },
    ],
    FL: [
      { id: "state_license", label: "Florida Food Handler Certificate",              note: "FL Dept. of Business & Professional Regulation" },
      { id: "food_permit",    label: "Mobile Food Establishment License",             note: "FL DBPR — required for all catering operations" },
    ],
    GA: [
      { id: "state_license", label: "Georgia Food Handler Certificate",              note: "ServSafe or equivalent — county health dept. approved" },
      { id: "food_permit",    label: "Georgia Catering / Food Service Permit",        note: "County Board of Health permit required" },
    ],
    TN: [
      { id: "state_license", label: "Tennessee Food Handler Permit",                 note: "TN Dept. of Health — required for all food service workers" },
      { id: "food_permit",    label: "Tennessee Mobile Food Unit Permit",             note: "County or city health dept. permit" },
    ],
  },
  Handyman: {
    TX: [{ id: "state_license", label: "Texas Business Registration / DBA",           note: "No license required for jobs under $50,000 — business registration needed" }],
    CA: [{ id: "state_license", label: "CA Handyman Exemption or B General Contractor", note: "Exempt under $500; over $500 requires CSLB B General Contractor license" }],
    FL: [{ id: "state_license", label: "Florida Handyman / Contractor Registration",  note: "Varies by county — check local municipality for handyman license threshold" }],
    GA: [{ id: "state_license", label: "Georgia Residential Contractor License",      note: "Required for projects over $2,500 — GA State Licensing Board" }],
    NC: [{ id: "state_license", label: "NC General Contractor License (if over $30k)", note: "NC Licensing Board for General Contractors" }],
  },
  Roofing: {
    TX: [{ id: "state_license", label: "TDLR Roofing Contractor Registration",        note: "Required statewide since Sept. 2019 — Texas Dept. of Licensing & Regulation" }],
    CA: [{ id: "state_license", label: "C-39 Roofing Contractor License (CSLB)",      note: "CA Contractors State License Board (cslb.ca.gov)" }],
    FL: [{ id: "state_license", label: "Florida Roofing Contractor License (DBPR)",   note: "FL Dept. of Business & Professional Regulation" }],
    GA: [{ id: "state_license", label: "Georgia Residential/Commercial Contractor License", note: "GA State Licensing Board" }],
    NC: [{ id: "state_license", label: "NC Roofing Contractor License",               note: "NC Licensing Board for General Contractors" }],
    NY: [{ id: "state_license", label: "NY Home Improvement Contractor License",      note: "NYC Dept. of Consumer & Worker Protection (or county-issued)" }],
    TN: [{ id: "state_license", label: "Tennessee Contractor License",                note: "TN Dept. of Commerce & Insurance — required for jobs over $25,000" }],
    AL: [{ id: "state_license", label: "Alabama General Contractor License",          note: "AL Licensing Board for General Contractors" }],
  },
  Carpentry: {
    TX: [{ id: "state_license", label: "Texas Business Registration / DBA",           note: "No specific carpentry license — general contractor license for large projects" }],
    CA: [{ id: "state_license", label: "C-5 Framing or B General Contractor License", note: "CA Contractors State License Board (cslb.ca.gov)" }],
    FL: [{ id: "state_license", label: "Florida Building Contractor License (DBPR)",  note: "Required for structural carpentry work" }],
    GA: [{ id: "state_license", label: "Georgia Residential Contractor License",      note: "GA State Licensing Board — required for projects over $2,500" }],
  },
  "Pest Control": {
    TX: [{ id: "state_license", label: "Texas Pest Control License (TPCL)",           note: "TX Dept. of Agriculture — required for all structural pest control work" }],
    CA: [{ id: "state_license", label: "CA Pest Control Operator License (CDFA)",     note: "CA Dept. of Food & Agriculture — Branch 2 structural license" }],
    FL: [{ id: "state_license", label: "Florida Pest Control License (FDACS)",        note: "FL Dept. of Agriculture & Consumer Services" }],
    GA: [{ id: "state_license", label: "Georgia Commercial Pesticide Applicator License", note: "GA Dept. of Agriculture — required statewide" }],
    NC: [{ id: "state_license", label: "NC Pesticide Applicator License",             note: "NC Dept. of Agriculture & Consumer Services" }],
    TN: [{ id: "state_license", label: "Tennessee Structural Pest Control License",   note: "TN Dept. of Agriculture" }],
    AL: [{ id: "state_license", label: "Alabama Pest Control License",                note: "AL Dept. of Agriculture & Industries" }],
    SC: [{ id: "state_license", label: "SC Pesticide Applicator License",             note: "SC Dept. of Pesticide Regulation" }],
    VA: [{ id: "state_license", label: "Virginia Pesticide Applicator License",       note: "VA Dept. of Agriculture & Consumer Services" }],
  },
};

// Returns trade-specific license docs for a given category + state, with universal docs appended
function getRequiredDocs(category, state) {
  const tradeDocs = (STATE_TRADE_DOCS[category] && STATE_TRADE_DOCS[category][state])
    ? STATE_TRADE_DOCS[category][state]
    : [{ id: "state_license", label: `State ${category} License / Permit`, note: `Check your state licensing board for ${category} requirements in your area` }];
  return [...tradeDocs, ...UNIVERSAL_DOCS];
}

// Computes verification badge from uploaded doc statuses
function computeVendorBadge(vendorDocs, requiredDocs) {
  const credApproved  = requiredDocs.every(d => vendorDocs[d.id]?.status === "approved");
  const churchApproved = CHURCH_VOUCHER_DOCS.every(d => vendorDocs[d.id]?.status === "approved");
  const anyUploaded   = [...requiredDocs, ...CHURCH_VOUCHER_DOCS].some(d => vendorDocs[d.id]);
  if (credApproved && churchApproved) return "super_verified";
  if (credApproved)                   return "platform_verified";
  if (churchApproved)                 return "community_vouched";
  if (anyUploaded)                    return "pending";
  return "unverified";
}

// ── Legal Documents ───────────────────────────────────────
const LEGAL_DOCS = {
  customer_guidelines: {
    title: "Community Guidelines",
    subtitle: "Cherylé Member Agreement · Effective May 2026",
    sections: [
      {
        heading: "1. Our Mission & Shared Values",
        body: "Cherylé is a faith-based marketplace built on trust, integrity, and community. Every member — customer and vendor alike — is expected to embody the values of honesty, respect, and Christian conduct in every interaction on this platform. By joining, you become part of a community that holds each other accountable to a higher standard.",
      },
      {
        heading: "2. Respectful Communication",
        body: "All communications through Cherylé must be conducted with dignity and respect. Harassment, threatening language, hate speech, discrimination based on race, gender, age, disability, religion, or any other characteristic is strictly prohibited. Treat every vendor as you would a brother or sister in your own congregation.",
      },
      {
        heading: "3. Honest Reviews & Feedback",
        body: "Reviews must be truthful, factual, and based on your direct experience with the vendor. Do not submit false, misleading, or retaliatory reviews. Do not offer payment or incentives in exchange for positive reviews. Reviews that contain personal attacks, profanity, or unverifiable claims will be removed. Abuse of the review system may result in account suspension.",
      },
      {
        heading: "4. Payment & Financial Obligations",
        body: "You agree to pay the amounts confirmed in any accepted quote or job agreement in a timely manner. Disputing a charge after work has been completed and accepted in good faith, or issuing a fraudulent chargeback, is a violation of these guidelines and may result in permanent account removal. If you have a genuine dispute, use Cherylé's built-in dispute resolution process before escalating externally.",
      },
      {
        heading: "5. Protecting Member Privacy",
        body: "You may not share, publish, screenshot, or redistribute the personal contact information (phone numbers, email addresses, home addresses) of vendors or other members obtained through this platform. All sensitive contact information accessed through Cherylé is provided solely for the purpose of completing a legitimate service engagement.",
      },
      {
        heading: "6. Prohibited Conduct",
        body: "The following are strictly prohibited and will result in immediate account termination: (a) soliciting vendors to conduct business outside the platform to avoid platform fees; (b) creating fake accounts or impersonating another person; (c) posting spam, advertisements, or irrelevant content in the Community Feed; (d) attempting to defraud vendors by falsely claiming work was not completed; (e) sharing login credentials with others; (f) using the platform for any purpose that violates federal, state, or local law.",
      },
      {
        heading: "7. Faith & Community Feed Standards",
        body: "The Community Feed is a sacred space for prayer requests, testimonies, and encouragement. All posts must be uplifting, faith-affirming, and respectful. Political arguments, divisive theological debates, or content that demeans any member of the faith community are not permitted. Posts that violate these standards will be removed without notice.",
      },
      {
        heading: "8. Enforcement & Account Actions",
        body: "Cherylé reserves the right to investigate any reported violation and take appropriate action, including content removal, temporary suspension, or permanent account termination. Appeals may be submitted to our support team within 30 days of any account action. We are committed to fair, prayerful consideration of every appeal.",
      },
      {
        heading: "9. Agreement",
        body: "By checking the agreement box and creating your account, you acknowledge that you have read, understood, and agree to abide by these Community Guidelines in full. These guidelines exist to protect you and every member of this community. We are grateful you have chosen to be a part of Cherylé.",
      },
    ],
  },

  vendor_guidelines: {
    title: "Vendor Community Guidelines",
    subtitle: "Cherylé Service Provider Agreement · Effective May 2026",
    sections: [
      {
        heading: "1. Our Mission & Professional Calling",
        body: "Cherylé exists to connect church-verified tradespeople with customers who trust in the same values you carry — honesty, quality work, and integrity before God and community. As a vendor on this platform, you are representing not only your business but your church family and the broader faith community. We hold that calling to the highest standard.",
      },
      {
        heading: "2. Licensing, Insurance & Legal Compliance",
        body: "You are legally required to hold all applicable licenses, certifications, and insurance mandated by your state and municipality for your trade. Operating without required credentials is a violation of these guidelines and potentially a violation of law. You must upload valid, current documentation through the platform's Documents & Credentials section. Cherylé reserves the right to suspend your listing pending verification and to remove listings where credentials cannot be confirmed.",
      },
      {
        heading: "3. Christian Integrity in Business",
        body: "You agree to conduct every job with honesty and transparency. This includes: providing accurate quotes without hidden fees; not beginning work beyond the agreed scope without written customer approval; not accepting payment for work that has not been completed to a reasonable professional standard; and treating every customer with the same respect and care you would give a member of your own congregation.",
      },
      {
        heading: "4. Quality of Work & Standing Behind Your Service",
        body: "All work performed through Cherylé must meet or exceed the professional standards expected for your trade. If a customer reports a legitimate defect in work you performed, you are expected to make it right in good faith before requesting platform intervention. Vendors with unresolved quality complaints may be subject to review, score penalties, or listing suspension.",
      },
      {
        heading: "5. Transparent & Honest Pricing",
        body: "All quotes submitted through the platform must be accurate and complete. You may not quote one price to win a job and then increase the price after work begins without the customer's explicit written consent. Price gouging, bait-and-switch tactics, or submitting inflated invoices are grounds for immediate removal from the platform.",
      },
      {
        heading: "6. Communication & Responsiveness",
        body: "You agree to respond to customer messages and quote requests within a reasonable timeframe. Accepting a job and then becoming unresponsive is a serious violation. If you are unable to complete a job you have accepted, you must notify the customer as early as possible through the platform so alternative arrangements can be made. Repeated no-shows or last-minute cancellations will result in score penalties.",
      },
      {
        heading: "7. Prohibited Business Practices",
        body: "The following are strictly prohibited: (a) soliciting customers to pay you directly outside the platform to circumvent fees after initial contact was made through Cherylé; (b) falsely advertising certifications, years of experience, or service capabilities; (c) using a church membership or pastor's reference obtained fraudulently; (d) submitting fake reviews of your own business or competitors; (e) operating under multiple accounts to circumvent a suspension; (f) subcontracting work to unlicensed individuals without disclosure.",
      },
      {
        heading: "8. Church Verification Responsibility",
        body: "If you are listed as church-verified, you have an ongoing obligation to maintain that relationship. If your church membership lapses or your pastor withdraws their endorsement, you must notify Cherylé within 30 days. Fraudulently maintaining a church-verified status after it has been revoked is grounds for permanent removal.",
      },
      {
        heading: "9. Enforcement & Appeals",
        body: "Cherylé maintains the right to investigate complaints, suspend listings pending review, and permanently remove vendors who violate these guidelines. Verified violations may be reported to licensing authorities where legally required. You may appeal any enforcement action within 30 days by contacting our vendor support team. We are committed to fair review of every situation.",
      },
      {
        heading: "10. Agreement",
        body: "By checking the agreement box, you confirm that you have read this agreement in full and commit to upholding these standards in every interaction through Cherylé. You understand that your reputation, your business listing, and the trust of this community depend on your integrity. We are honored to have you as a part of this mission.",
      },
    ],
  },

  customer_terms: {
    title: "Terms of Service & Privacy Policy",
    subtitle: "Cherylé Customer Agreement · Effective May 2026",
    sections: [
      {
        heading: "TERMS OF SERVICE",
        body: "",
      },
      {
        heading: "1. Acceptance of Terms",
        body: "By creating an account and using Cherylé (\"the Platform\"), you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not use the Platform. Cherylé operates as a marketplace connecting customers with church-verified service providers and does not itself provide any trade services.",
      },
      {
        heading: "2. Account Eligibility & Responsibilities",
        body: "You must be at least 18 years of age to create an account. You are responsible for maintaining the confidentiality of your login credentials and for all activity that occurs under your account. You agree to provide accurate, current, and complete information during registration and to update that information as needed. Cherylé reserves the right to terminate accounts that contain false information.",
      },
      {
        heading: "3. Platform Role & Limitations",
        body: "Cherylé is a marketplace platform, not a contractor or service provider. We do not guarantee the quality, safety, legality, or completion of any services offered by vendors listed on our platform. While we verify church affiliation and review submitted credentials, we cannot be held liable for the work product or conduct of any individual vendor. You engage vendors at your own discretion.",
      },
      {
        heading: "4. Payments, Quotes & Fees",
        body: "Payments made through the platform are subject to our processing terms. Free-tier users receive 1 free quote request per day; additional quotes are charged at $1.99 each. Subscription billing is processed monthly and will renew automatically until cancelled. You may cancel your subscription at any time; cancellations take effect at the end of the current billing period. No refunds are issued for partial months.",
      },
      {
        heading: "5. Acceptable Use",
        body: "You agree to use the Platform solely for lawful purposes and in accordance with our Community Guidelines. You may not use the Platform to transmit unsolicited communications, collect information about other users without consent, or engage in any activity that disrupts or interferes with the Platform's operation. Automated scraping, bots, or data harvesting tools are strictly prohibited.",
      },
      {
        heading: "6. User-Generated Content",
        body: "Reviews, job posts, messages, and Community Feed posts you submit are your responsibility. By submitting content, you grant Cherylé a non-exclusive, royalty-free license to display and use that content for platform operation and promotion. You warrant that your content does not infringe third-party rights, violate any law, or contain false or defamatory statements. We reserve the right to remove any content at our discretion.",
      },
      {
        heading: "7. Dispute Resolution",
        body: "In the event of a dispute with a vendor, you agree to first attempt resolution through Cherylé's in-platform messaging and dispute process. For unresolved disputes, you and Cherylé agree to binding arbitration on an individual basis in accordance with the rules of the American Arbitration Association. Class action lawsuits are waived by all parties to the fullest extent permitted by law.",
      },
      {
        heading: "8. Limitation of Liability",
        body: "To the maximum extent permitted by applicable law, Cherylé, its officers, directors, employees, and affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Platform or any services engaged through it. Our total liability to you for any claim shall not exceed the amount you paid to Cherylé in the 12 months preceding the claim.",
      },
      {
        heading: "9. Modifications to Terms",
        body: "Cherylé reserves the right to update these Terms at any time. We will provide notice of material changes via the app or email. Continued use of the Platform following notice of changes constitutes your acceptance of the updated Terms. We encourage you to review these Terms periodically.",
      },
      {
        heading: "— PRIVACY POLICY —",
        body: "",
      },
      {
        heading: "10. Information We Collect",
        body: "We collect information you provide directly: name, email address, phone number, home address, church affiliation, and payment information. We also collect information automatically when you use the Platform: device type, IP address, pages viewed, search queries, and interactions with vendor listings. We use cookies and similar technologies to improve your experience.",
      },
      {
        heading: "11. How We Use Your Information",
        body: "We use your information to: create and manage your account; connect you with matching service providers; process payments; send transactional and promotional communications (you may opt out of promotional emails at any time); improve and personalize your platform experience; comply with legal obligations; and prevent fraud and abuse.",
      },
      {
        heading: "12. Information Sharing",
        body: "We do not sell your personal information. We share information with: (a) vendors, but only the minimum required for a service engagement (e.g., your first name, neighborhood, and job description — never your full address until you authorize it); (b) payment processors for transaction handling; (c) service providers who assist in platform operations under confidentiality agreements; (d) law enforcement when required by law or to protect the safety of our community.",
      },
      {
        heading: "13. Your Rights & Choices",
        body: "You have the right to access, correct, or delete your personal data at any time through your account settings or by contacting us. You may opt out of marketing communications using the unsubscribe link in any email. You may request a copy of the personal data we hold about you. California residents have additional rights under the CCPA. To exercise any of these rights, contact privacy@cheryle.com.",
      },
      {
        heading: "14. Data Security",
        body: "We implement industry-standard security measures including encryption in transit and at rest, access controls, and regular security reviews. However, no system is completely secure. You are responsible for maintaining the security of your account credentials. Please notify us immediately at security@cheryle.com if you believe your account has been compromised.",
      },
      {
        heading: "15. Data Retention",
        body: "We retain your account information for as long as your account is active and for up to 7 years thereafter as required for legal and financial compliance purposes. Deleted account data is purged from active systems within 90 days, after which it may remain in backup archives for up to 12 additional months.",
      },
      {
        heading: "16. Contact Us",
        body: "For questions about these Terms or our Privacy Policy, contact us at: Cherylé Inc. · support@cheryle.com · privacy@cheryle.com. For urgent concerns or to report a safety issue: safety@cheryle.com. We are committed to responding to all inquiries within 3 business days.",
      },
    ],
  },

  vendor_terms: {
    title: "Terms of Service & Privacy Policy",
    subtitle: "Cherylé Vendor Agreement · Effective May 2026",
    sections: [
      {
        heading: "VENDOR TERMS OF SERVICE",
        body: "",
      },
      {
        heading: "1. Acceptance of Terms",
        body: "By registering as a vendor on Cherylé (\"the Platform\"), you agree to be bound by these Terms. These Vendor Terms govern your use of the Platform as a service provider and are in addition to our Community Guidelines. If you do not agree to these Terms, you may not list services on the Platform.",
      },
      {
        heading: "2. Vendor Eligibility & Verification",
        body: "To be listed as an active vendor, you must: (a) be at least 18 years of age; (b) be an active member in good standing of a recognized Christian church; (c) hold all licenses, certifications, and insurance required by your state and municipality for your trade; and (d) complete the platform's verification process including uploading valid documentation. Cherylé reserves the right to deny or revoke any listing at its discretion.",
      },
      {
        heading: "3. Platform Subscription Fees",
        body: "Vendor access is available at three tiers: Starter (Free), Professional ($19.99/month), and Elite Business ($39.99/month). Paid subscriptions are billed monthly and renew automatically. You may cancel at any time; cancellation takes effect at the end of the current billing period. No prorated refunds are issued for partial months. Cherylé reserves the right to modify pricing with 30 days' advance notice.",
      },
      {
        heading: "4. Service Delivery Obligations",
        body: "By accepting a quote or job through the Platform, you enter into a service agreement directly with the customer. Cherylé is not a party to that agreement. You are solely responsible for: delivering the agreed services to a professional standard; maintaining required insurance coverage for all work performed; complying with all applicable safety codes, permits, and regulations; and honoring the price and scope agreed upon at the time of the quote.",
      },
      {
        heading: "5. Representations & Warranties",
        body: "By maintaining your vendor listing, you represent and warrant on an ongoing basis that: all credentials, licenses, and certifications you have uploaded are current, valid, and unrevoked; all information in your profile is accurate and not misleading; you carry active general liability insurance in at least the minimum amounts required for your trade and state; and you are legally authorized to work in the United States.",
      },
      {
        heading: "6. Intellectual Property",
        body: "By uploading photos, videos, portfolio items, or other content to the Platform, you grant Cherylé a non-exclusive, royalty-free, worldwide license to display, reproduce, and promote that content for platform operation and marketing. You retain ownership of your content. You may not upload content that infringes third-party intellectual property rights.",
      },
      {
        heading: "7. Prohibited Activities",
        body: "Vendors are strictly prohibited from: soliciting customers to transact outside the platform after initial contact was made through Cherylé; submitting fraudulent documents or false credentials; operating under multiple accounts; engaging in price gouging or deceptive pricing; and any conduct that brings the Cherylé community into disrepute. Violations may result in immediate termination and reporting to relevant licensing authorities.",
      },
      {
        heading: "8. Termination",
        body: "Either party may terminate this agreement at any time. Cherylé may suspend or terminate your listing immediately and without prior notice for material violations of these Terms or the Community Guidelines. Upon termination, your access to vendor features will cease at the end of the current billing cycle. Active job obligations entered into prior to termination remain in effect.",
      },
      {
        heading: "9. Indemnification",
        body: "You agree to indemnify, defend, and hold harmless Cherylé and its officers, directors, and employees from any claims, damages, losses, and expenses (including reasonable attorneys' fees) arising from your: provision of services to customers; breach of these Terms or the Community Guidelines; violation of any applicable law; or infringement of any third-party rights.",
      },
      {
        heading: "10. Limitation of Liability",
        body: "Cherylé's total liability to you for any claim shall not exceed the subscription fees you paid in the 3 months preceding the claim. We are not liable for lost profits, lost business opportunities, or any indirect or consequential damages. The Platform is provided 'as is' without warranty of uptime, search visibility, or lead volume.",
      },
      {
        heading: "— PRIVACY POLICY —",
        body: "",
      },
      {
        heading: "11. Business Information We Collect",
        body: "We collect your business name, trade category, business address, phone, email, years in business, church affiliation, pastor references, and uploaded credential documents. Documents you upload for verification are stored securely and are only accessible to authorized Cherylé verification staff. We do not share credential documents with customers.",
      },
      {
        heading: "12. How We Use Vendor Information",
        body: "We use your information to: create and display your public vendor listing; match you with relevant job requests; process subscription billing; send job alerts and platform communications; verify your credentials and church membership; and calculate your trust score. Your public profile (business name, trade, church, rating, and badge) is visible to all platform users.",
      },
      {
        heading: "13. What Customers Can See",
        body: "Customers on free and basic tiers see your business name, trade category, church name, rating, and verification badge. Your direct phone number and email are only visible to Verified Church Member tier and above. Your full business address is never displayed publicly — location is shown only as an approximate distance. You control what additional information appears in your profile bio.",
      },
      {
        heading: "14. Data Security & Credential Documents",
        body: "Uploaded credential documents (licenses, insurance certificates, pastor letters) are stored with AES-256 encryption and access-logged. Only authorized verification personnel may view these documents. We do not transmit credential documents to third parties except as required by law. Documents are retained for 7 years following account termination for compliance purposes.",
      },
      {
        heading: "15. Your Rights & Contact",
        body: "You may request access to, correction of, or deletion of your personal data at any time. To exercise your rights or for any privacy questions, contact: privacy@cheryle.com. For platform support: support@cheryle.com. For urgent issues: safety@cheryle.com. We respond to all vendor inquiries within 2 business days.",
      },
    ],
  },
};

// ── Legal Document Modal ───────────────────────────────────
function LegalDocModal({ docKey, onAgree, onClose }) {
  const doc = LEGAL_DOCS[docKey];
  const [scrolled, setScrolled] = useState(false);

  function handleScroll(e) {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60) setScrolled(true);
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,5,30,0.85)", zIndex: 600, display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ background: "#1e0a38", padding: "20px 20px 16px", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#fff" }}>{doc.title}</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 3 }}>{doc.subtitle}</div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.12)", border: "none", color: "#fff", borderRadius: 8, padding: "6px 11px", fontSize: 14, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>✕</button>
        </div>
        {!scrolled && (
          <div style={{ marginTop: 12, background: "rgba(217,119,6,0.18)", border: "1px solid rgba(217,119,6,0.4)", borderRadius: 8, padding: "7px 12px", fontSize: 11, color: "#fde68a", fontWeight: 600 }}>
            📖 Please scroll through the full document to confirm your agreement.
          </div>
        )}
        {scrolled && (
          <div style={{ marginTop: 12, background: "rgba(22,163,74,0.2)", border: "1px solid rgba(22,163,74,0.4)", borderRadius: 8, padding: "7px 12px", fontSize: 11, color: "#86efac", fontWeight: 600 }}>
            ✓ You have read the full document. You may now confirm your agreement below.
          </div>
        )}
      </div>

      {/* Scrollable body */}
      <div
        onScroll={handleScroll}
        style={{ flex: 1, overflowY: "auto", background: "#fff", padding: "20px 20px 8px" }}
      >
        {doc.sections.map((s, i) => (
          <div key={i} style={{ marginBottom: 20 }}>
            {s.heading && s.body === "" ? (
              <div style={{ fontSize: 13, fontWeight: 800, color: "#1e0a38", textTransform: "uppercase", letterSpacing: "0.1em", borderBottom: "2px solid #6d28d9", paddingBottom: 6, marginTop: i > 0 ? 12 : 0 }}>{s.heading}</div>
            ) : (
              <>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#1e0a38", marginBottom: 6 }}>{s.heading}</div>
                <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.7 }}>{s.body}</div>
              </>
            )}
          </div>
        ))}
        <div style={{ height: 20 }} />
      </div>

      {/* Footer confirm */}
      <div style={{ background: "#fff", borderTop: "1.5px solid #e5e7eb", padding: "14px 20px 28px", flexShrink: 0 }}>
        <button
          onClick={scrolled ? () => { onAgree(); onClose(); } : undefined}
          style={{
            width: "100%", padding: "15px",
            background: scrolled ? "#166534" : "#d1d5db",
            color: scrolled ? "#fff" : "#9ca3af",
            border: "none", borderRadius: 13,
            fontSize: 15, fontWeight: 800,
            cursor: scrolled ? "pointer" : "not-allowed",
            fontFamily: "inherit",
            transition: "background 0.3s",
          }}
        >
          {scrolled ? "I Have Read and Agree ✓" : "Scroll to bottom to enable →"}
        </button>
        <div style={{ textAlign: "center", fontSize: 11, color: "#9ca3af", marginTop: 8 }}>
          This constitutes a legally binding agreement
        </div>
      </div>
    </div>
  );
}

// ── Vendor Rewards per tier ───────────────────────────────
const VENDOR_TIERS = {
  starter: {
    label: "Starter", price: "Free", icon: "🌱",
    color: "#78716c", bg: "#f5f5f4", border: "#e7e5e4",
    perks: [
      "~🌱 Starter — Free",
      "Basic directory listing (bottom of search results)",
      "See up to 5 job posts per day on the board",
      "2 bids per day · 3 quotes per month",
      "No in-app messaging (customers can't reach you directly)",
      "No work showcase posts",
      "No profile analytics",
      "No verified badge",
      "Community Feed — view only",
    ],
    blocked: [
      "Full job board access",
      "In-app messaging & calls",
      "Work showcase posts",
      "Profile view analytics",
      "Verified vendor badge",
      "Priority or boosted placement",
      "Job alerts",
    ],
    limits: { jobBoardSlots: 5, bidsPerDay: 2, quotesPerMonth: 3 },
  },
  professional: {
    label: "Professional", price: "$19.99 / month", icon: "⭐",
    color: "#6d28d9", bg: "#f5f3ff", border: "#ddd6fe",
    perks: [
      "~Everything in Starter",
      "Basic directory listing",
      "Community Feed access",
      "~⭐ Professional Additions",
      "Full job board — see all open requests",
      "Unlimited bids & up to 20 quotes per month",
      "In-app messaging (up to 30 messages/month)",
      "3 in-app client calls per month",
      "5 work showcase posts per month",
      "⭐ Professional badge on profile & listings",
      "Boosted placement in search results",
      "Priority job alerts for your trade",
      "Profile view analytics",
      "Respond to urgent job requests",
    ],
    blocked: [
      "Pinned at top of search",
      "Featured vendor spotlight",
      "Unlimited messaging & calls",
      "Newsletter & social media feature",
      "Dedicated support",
    ],
    limits: { quotesPerMonth: 20, messagesPerMonth: 30, callsPerMonth: 3, showcasePerMonth: 5 },
  },
  elite: {
    label: "Elite Business", price: "$39.99 / month", icon: "👑",
    color: "#b45309", bg: "#fffbeb", border: "#fcd34d",
    perks: [
      "~Everything in Professional",
      "Full job board access",
      "Unlimited bids & quotes",
      "In-app messaging (up to 30/month)",
      "3 in-app calls/month",
      "5 showcase posts/month",
      "⭐ Professional badge",
      "Boosted placement & priority alerts",
      "Profile analytics",
      "~👑 Elite Business Exclusives",
      "Pinned at top of ALL search results",
      "👑 Featured vendor spotlight on home screen",
      "Unlimited messaging & in-app calls",
      "Unlimited work showcase posts",
      "Advanced analytics & client insights",
      "Monthly Cherylé newsletter feature",
      "Social media spotlight (Instagram & Facebook)",
      "Dedicated account support line",
      "Exclusive Elite vendor-only deals & perks",
      "First access to every new platform feature",
    ],
    blocked: [],
    limits: {},
  },
};

const TIER_REWARDS = [
  {
    tier: "Standard", icon: "🌱", color: "#78716c", bg: "#f5f5f4", border: "#e7e5e4", minScore: 0,
    perks: [
      { id: "listing",   icon: "📋", label: "Basic Directory Listing",   desc: "Your business listed in the Cherylé directory",          claimable: false },
      { id: "board",     icon: "📌", label: "Job Board Access",           desc: "Browse and bid on community job requests",                   claimable: false },
      { id: "feed",      icon: "📰", label: "Community Feed Posting",     desc: "Share work showcases and updates with the community",        claimable: false },
    ],
  },
  {
    tier: "Rising", icon: "🔼", color: "#1e40af", bg: "#dbeafe", border: "#93c5fd", minScore: 58,
    perks: [
      { id: "bump",      icon: "🎯", label: "Search Rank Boost",          desc: "Appear higher in category search results automatically",     claimable: false },
      { id: "spotlight", icon: "📣", label: "1 Free Spotlight Post/mo",   desc: "Pin one post to the top of the community feed each month",   claimable: true,  reward: "Spotlight Post" },
      { id: "alerts",    icon: "🔔", label: "Priority Job Alerts",        desc: "Get notified 15 min before Standard vendors on new jobs",    claimable: false },
    ],
  },
  {
    tier: "Top Rated", icon: "⭐", color: "#6d28d9", bg: "#ede9fe", border: "#c4b5fd", minScore: 72,
    perks: [
      { id: "gift10",    icon: "💳", label: "$10 Visa Gift Card",         desc: "Earned every quarter you maintain Top Rated status",         claimable: true,  reward: "$10 Visa Gift Card" },
      { id: "badge",     icon: "🏅", label: "Top Rated Badge",            desc: "Displayed on your listing, bids, and all feed posts",        claimable: false },
      { id: "analytics", icon: "📊", label: "Profile View Analytics",     desc: "See how many customers viewed your profile this month",      claimable: false },
      { id: "freelisting",icon: "🆓", label: "30-Day Free Premium Listing",desc: "Boost to Premium tier listing — no subscription needed",    claimable: true,  reward: "30-Day Premium Listing" },
    ],
  },
  {
    tier: "Elite", icon: "🏆", color: "#92400e", bg: "#fef3c7", border: "#fcd34d", minScore: 88,
    perks: [
      { id: "gift25",    icon: "💵", label: "$25 Visa Gift Card",         desc: "Earned every month you maintain Elite status",               claimable: true,  reward: "$25 Visa Gift Card" },
      { id: "pinned",    icon: "👑", label: "Pinned at Top of All Searches", desc: "Your listing appears first in your category — always",    claimable: false },
      { id: "support",   icon: "📞", label: "Priority Support Line",      desc: "Direct access to the Cherylé support team",             claimable: false },
      { id: "newsletter",icon: "📰", label: "Monthly Newsletter Feature", desc: "Your business highlighted in our community newsletter",      claimable: true,  reward: "Newsletter Feature" },
      { id: "social",    icon: "🎤", label: "Social Media Spotlight",     desc: "Featured on Cherylé Instagram, Facebook & app homepage", claimable: true,  reward: "Social Media Spotlight" },
    ],
  },
];

// ══════════════════════════════════════════════════════════
//  JOB BOARD & VENDOR BACK-OFFICE DATA
// ══════════════════════════════════════════════════════════
const SAMPLE_JOB_POSTINGS = [
  { id: 1, title: "Leaky kitchen faucet repair", category: "Plumber", city: "Atlanta", state: "GA", budget: "$75–$150", urgency: "This week", description: "Kitchen faucet dripping constantly. Need a licensed plumber. House is occupied with young kids.", postedBy: "Sarah M.", postedAgo: "2h ago", bids: 3, verified: true },
  { id: 2, title: "Bi-weekly lawn care", category: "Landscaper", city: "Decatur", state: "GA", budget: "$60 / visit", urgency: "Recurring", description: "Need reliable lawn mowing every two weeks. Approx 0.3 acre flat yard with a gate.", postedBy: "Marcus T.", postedAgo: "5h ago", bids: 7, verified: true },
  { id: 3, title: "Kids bedroom painting — 2 rooms", category: "Painter", city: "Stone Mountain", state: "GA", budget: "$400–$600", urgency: "Within 2 weeks", description: "Two kids bedrooms need fresh paint. Will supply color swatches. Walls only, no trim.", postedBy: "Donna R.", postedAgo: "1d ago", bids: 5, verified: false },
  { id: 4, title: "Car tune-up + oil change", category: "Mechanic", city: "College Park", state: "GA", budget: "$150–$250", urgency: "ASAP", description: "2018 Honda Accord needs full tune-up and oil change. Running rough at idle.", postedBy: "Kevin J.", postedAgo: "3h ago", bids: 2, verified: true },
  { id: 5, title: "Church anniversary catering — 150 guests", category: "Catering", city: "East Point", state: "GA", budget: "$1,500–$2,500", urgency: "June 15", description: "Anniversary banquet for our congregation. Southern food preferred. Full setup and cleanup required.", postedBy: "Pastor Williams", postedAgo: "2d ago", bids: 4, verified: true },
  { id: 6, title: "Bathroom deep clean — 2 baths", category: "Cleaning", city: "Lithonia", state: "GA", budget: "$80–$120", urgency: "This weekend", description: "Two bathrooms need deep cleaning before family visit. Include tile grout scrubbing.", postedBy: "Anita B.", postedAgo: "6h ago", bids: 9, verified: true },
  { id: 7, title: "Outlet installation — home office", category: "Electrician", city: "Morrow", state: "GA", budget: "$200–$350", urgency: "Next week", description: "Need 3 new outlets added to a home office. Existing panel has room for circuits.", postedBy: "Derek F.", postedAgo: "4h ago", bids: 1, verified: true },
  { id: 8, title: "Bathroom tile replacement", category: "Tile & Flooring", city: "Riverdale", state: "GA", budget: "$500–$900", urgency: "Flexible", description: "Shower tile cracked and needs full replacement. About 40 sq ft. Tile TBD.", postedBy: "Christine Y.", postedAgo: "3d ago", bids: 6, verified: false },
];

const VENDOR_MY_JOBS = [
  { id: 1, title: "Interior painting — 3 BR home", customer: "Johnson Family", status: "Active", date: "May 10, 2026", amount: "$850", city: "Atlanta, GA" },
  { id: 2, title: "Touch-up — church exterior", customer: "Grace Community Church", status: "Completed", date: "Apr 28, 2026", amount: "$1,200", city: "Decatur, GA" },
  { id: 3, title: "Hallway & staircase repaint", customer: "Thomas P.", status: "Pending", date: "May 18, 2026", amount: "$320", city: "Marietta, GA" },
  { id: 4, title: "Kitchen cabinet painting", customer: "Williams Home", status: "Declined", date: "Apr 15, 2026", amount: "—", city: "Smyrna, GA" },
  { id: 5, title: "Accent wall — living room", customer: "Davis Residence", status: "Completed", date: "Apr 5, 2026", amount: "$220", city: "Tucker, GA" },
];

const JOB_STATUS_STYLE = {
  Active:    { color: "#6d28d9", bg: "#ede9fe" },
  Pending:   { color: "#d97706", bg: "#fef3c7" },
  Completed: { color: "#166534", bg: "#dcfce7" },
  Declined:  { color: "#b91c1c", bg: "#fee2e2" },
};

const SAMPLE_NOTIFICATIONS = [
  { id: 1, type: "quote",    icon: "💬", title: "New Quote Received",  body: "David's Painting Co. sent a quote on your Painting job.",     time: "2m ago",  read: false },
  { id: 2, type: "accepted", icon: "✅", title: "Job In Progress",     body: "Solomon's Landscaping accepted your lawn care request.",      time: "1h ago",  read: false },
  { id: 3, type: "message",  icon: "✉️", title: "New Message",         body: "Noah's Plumbing replied to your plumbing request.",           time: "3h ago",  read: true  },
  { id: 4, type: "system",   icon: "✦",  title: "Get Church Verified", body: "Unlock Verified status free — ask your pastor to confirm.",  time: "1d ago",  read: true  },
  { id: 5, type: "review",   icon: "⭐", title: "Leave a Review",      body: "How did Ruth's House Cleaning do on your recent job?",       time: "2d ago",  read: true  },
];

const VENDOR_NOTIFICATIONS = [
  { id: 1, type: "job",      icon: "📌", title: "New Job Posted",       body: "A Painter job was posted in your area — College Park, GA.",   time: "5m ago",  read: false },
  { id: 2, type: "accepted", icon: "✅", title: "Quote Accepted!",      body: "Sarah M. accepted your quote for Kids Bedroom Painting.",    time: "2h ago",  read: false },
  { id: 3, type: "message",  icon: "✉️", title: "New Message",          body: "Marcus T. sent you a message about his lawn care job.",       time: "4h ago",  read: true  },
  { id: 4, type: "system",   icon: "👑", title: "Go Premium",           body: "Pin your jobs to the top of the board for $9.99/month.",     time: "2d ago",  read: true  },
];

// type: "ctv" = customer→vendor, "vtc" = vendor→customer
// jobId: null = legacy/sample (always visible), number = requires paired review to display
const SAMPLE_REVIEWS = [
  { id: 1,  jobId: null, type: "ctv", vendorId: 1, vendorName: "David's Painting Co.",  author: "Sarah M.",     rating: 5, text: "David did an amazing job! On time, clean, and very professional.",               date: "Apr 20, 2026" },
  { id: 2,  jobId: null, type: "ctv", vendorId: 1, vendorName: "David's Painting Co.",  author: "Marcus T.",    rating: 5, text: "Great work at a fair price. Our church uses him for everything.",                 date: "Mar 15, 2026" },
  { id: 3,  jobId: null, type: "ctv", vendorId: 2, vendorName: "Emmanuel Auto Repair",  author: "Kevin J.",     rating: 5, text: "Fixed my car same day. Emmanuel is honest and thorough.",                        date: "Apr 18, 2026" },
  { id: 4,  jobId: null, type: "ctv", vendorId: 3, vendorName: "Solomon's Landscaping", author: "Anita B.",     rating: 5, text: "Beautiful lawn every time. Solomon shows up with a smile and a prayer.",         date: "Apr 10, 2026" },
  { id: 5,  jobId: null, type: "ctv", vendorId: 4, vendorName: "Peter's Tile & Flooring",author: "Christine Y.",rating: 5, text: "Perfect tile work. Peter took his time and it shows.",                         date: "Apr 2, 2026"  },
  { id: 6,  jobId: null, type: "ctv", vendorId: 5, vendorName: "Noah's Plumbing",       author: "Donna R.",     rating: 5, text: "Noah fixed the leak quickly. Prayed with us before leaving — truly community.", date: "Apr 5, 2026"  },
  { id: 7,  jobId: null, type: "ctv", vendorId: 6, vendorName: "Ruth's House Cleaning", author: "Derek F.",     rating: 5, text: "Ruthie's team is thorough and trustworthy. House was spotless.",                date: "Apr 12, 2026" },
  { id: 8,  jobId: null, type: "ctv", vendorId: 7, vendorName: "Caleb's Electrical",    author: "Pastor W.",    rating: 5, text: "Caleb wired our entire fellowship hall. Licensed, insured, and God-fearing.",   date: "Mar 28, 2026" },
];

const SAMPLE_CUSTOMER_REVIEWS = [
  { id: 101, type: "vtc", mediaType: "video",  customerName: "Sarah M.",      author: "David's Painting Co.", rating: 5, text: "Sarah was communicative, paid on time, and had the space ready. A real pleasure to serve. Video walkthrough attached.",   date: "Apr 22, 2026", timestamp: Date.now() - 1000000 },
  { id: 102, type: "vtc", mediaType: "photo",  customerName: "Sarah M.",      author: "Noah's Plumbing",      rating: 5, text: "Showed us a photo of what needed fixing before we even arrived. Great client — professional and respectful.",              date: "Mar 10, 2026", timestamp: Date.now() - 2000000 },
  { id: 103, type: "vtc", mediaType: "text",   customerName: "Kevin J.",       author: "Emmanuel Auto Repair", rating: 4, text: "Kevin was straightforward and had all his info ready. Easy job to complete.",                                            date: "Apr 19, 2026", timestamp: Date.now() - 500000  },
  { id: 104, type: "vtc", mediaType: "video",  customerName: "Pastor Williams",author: "Catering by Grace",   rating: 5, text: "Pastor Williams organized everything beautifully. He even prayed over the meal. Truly a joy to serve.",                   date: "Apr 30, 2026", timestamp: Date.now() - 100000  },
  { id: 105, type: "vtc", mediaType: "text",   customerName: "Marcus T.",      author: "Caleb's Electrical",  rating: 5, text: "Clear instructions, on-site and ready to go. Marcus made the job smooth.",                                              date: "Mar 29, 2026", timestamp: Date.now() - 3000000 },
];

// ══════════════════════════════════════════════════════════
//  BID QUOTE MODAL  (vendor → customer)
// ══════════════════════════════════════════════════════════
function BidQuoteModal({ job, vendorInfo, currentBidCount = 0, onSubmit, onClose }) {
  const [form, setForm] = useState({ amount: "", timeline: "", message: "", terms: "" });
  const [sent, setSent] = useState(false);
  const canSubmit = currentBidCount < MAX_BIDS_PER_VENDOR;
  const set = (f, v) => setForm(p => ({ ...p, [f]: v }));
  const block = e => e.preventDefault();

  const overlay = { position: "fixed", inset: 0, background: "rgba(15,5,30,0.75)", zIndex: 400, display: "flex", alignItems: "flex-end", justifyContent: "center" };
  const sheet  = { background: "#fff", borderRadius: "22px 22px 0 0", width: "100%", maxWidth: 430, padding: "22px 20px 36px", boxShadow: "0 -8px 40px rgba(0,0,0,0.25)", fontFamily: "system-ui, sans-serif", maxHeight: "90vh", overflowY: "auto" };
  const inp    = { width: "100%", boxSizing: "border-box", padding: "11px 13px", fontSize: 15, border: `1.5px solid ${C.border}`, borderRadius: 11, fontFamily: "inherit", outline: "none", color: C.text, background: "#fafaf8", marginBottom: 12 };
  const lbl    = { fontSize: 12, fontWeight: 600, color: C.text, display: "block", marginBottom: 5 };

  if (sent) return (
    <div style={overlay} onClick={onClose}>
      <div style={sheet} onClick={e => e.stopPropagation()}>
        <div style={{ textAlign: "center", padding: "20px 0 10px" }}>
          <div style={{ fontSize: 50, marginBottom: 14 }}>📨</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.text, marginBottom: 8 }}>Quote Sent!</div>
          <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, marginBottom: 20 }}>
            Your quote of <b style={{ color: C.primary }}>${form.amount}</b> has been sent to the customer for <b>{job.title}</b>. They'll respond through Cherylé.
          </div>
          <button onClick={onClose} style={{ padding: "12px 32px", background: C.primary, color: "#fff", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Done</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={overlay} onClick={onClose}>
      <div style={sheet} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: C.text }}>Submit a Quote</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>{vendorInfo.businessName} · {vendorInfo.category}</div>
          </div>
          <button onClick={onClose} style={{ background: C.greenBg, border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 14, cursor: "pointer", color: C.primary, fontWeight: 700 }}>✕</button>
        </div>

        {/* Job summary */}
        <div style={{ background: C.greenBg, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 14px", marginBottom: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.primary }}>📌 {job.title}</div>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>📍 {job.city}{job.state ? `, ${job.state}` : ""} · 💰 Budget: {job.budget || "Open"}</div>
        </div>

        <label style={lbl}>Your Quote Amount *</label>
        <div style={{ position: "relative", marginBottom: 12 }}>
          <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", fontSize: 16, fontWeight: 700, color: C.primary }}>$</span>
          <input style={{ ...inp, paddingLeft: 26, marginBottom: 0, fontSize: 18, fontWeight: 700, color: C.primary }} type="number" placeholder="0.00" value={form.amount} onChange={e => set("amount", e.target.value)} onCopy={block} onCut={block} />
        </div>

        <label style={lbl}>Estimated Timeline *</label>
        <select style={inp} value={form.timeline} onChange={e => set("timeline", e.target.value)}>
          <option value="">Select timeline...</option>
          {["Same day", "1–2 days", "3–5 days", "1 week", "1–2 weeks", "2–4 weeks", "Flexible"].map(t => <option key={t}>{t}</option>)}
        </select>

        <label style={lbl}>Cover Message *</label>
        <textarea style={{ ...inp, resize: "vertical", minHeight: 90, marginBottom: 12 }} placeholder="Introduce yourself and describe your approach to this job..." value={form.message} onChange={e => set("message", e.target.value)} onCopy={block} onCut={block} onContextMenu={block} />

        <label style={lbl}>Terms / Notes (optional)</label>
        <textarea style={{ ...inp, resize: "vertical", minHeight: 60, marginBottom: 16 }} placeholder="e.g. 50% deposit required, materials included, licensed and insured..." value={form.terms} onChange={e => set("terms", e.target.value)} onCopy={block} onCut={block} onContextMenu={block} />

        <div style={{ fontSize: 11, color: C.muted, marginBottom: 10 }}>
          🔒 Your contact details are not shared. The customer will reply through Cherylé messaging.
        </div>
        <div style={{ fontSize: 12, color: C.text, marginBottom: 16, fontWeight: 600 }}>
          {`Quotes used: ${currentBidCount} / ${MAX_BIDS_PER_VENDOR}`}{currentBidCount >= MAX_BIDS_PER_VENDOR ? " — limit reached" : ""}
        </div>

        <button
          onClick={() => {
            if (!canSubmit) return;
            if (!form.amount || !form.timeline || !form.message.trim()) return alert("Amount, timeline, and message are required.");
            onSubmit({ id: Date.now(), jobId: job.id, jobTitle: job.title, vendorName: vendorInfo.businessName, vendorCategory: vendorInfo.category, amount: form.amount, timeline: form.timeline, message: form.message, terms: form.terms, status: "pending", sentAt: "Just now" });
            setSent(true);
          }}
          disabled={!canSubmit}
          style={{ width: "100%", padding: "14px", background: canSubmit ? C.primary : "#9ca3af", color: "#fff", border: "none", borderRadius: 13, fontSize: 16, fontFamily: "inherit", fontWeight: 700, cursor: canSubmit ? "pointer" : "not-allowed", boxShadow: canSubmit ? "0 4px 14px rgba(109,40,217,0.3)" : "none" }}
        >
          {canSubmit ? "Send Quote →" : "Max quotes reached"}
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  BID LIST MODAL  (customer views quotes on their job)
// ══════════════════════════════════════════════════════════
function BidListModal({ job, bids, schedules = [], onAccept, onDecline, onMessage, onRequestSchedule, onClose }) {
  const jobBids = bids.filter(b => b.jobId === job.id);
  const sortedBids = [...jobBids].sort((a, b) => Number(a.amount) - Number(b.amount));
  const hasAccepted = jobBids.some(b => b.status === "accepted");
  const acceptedBid = jobBids.find(b => b.status === "accepted");
  const schedule = schedules.find(s => s.jobId === job.id);

  const overlay = { position: "fixed", inset: 0, background: "rgba(15,5,30,0.75)", zIndex: 400, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "20px 12px", overflowY: "auto" };
  const sheet   = { background: "#f5f3ff", borderRadius: 20, width: "100%", maxWidth: 430, padding: "0 0 20px", boxShadow: "0 20px 60px rgba(0,0,0,0.3)", fontFamily: "system-ui, sans-serif", overflow: "hidden" };

  const statusStyle = { accepted: { color: "#166534", bg: "#dcfce7", label: "✓ Accepted" }, declined: { color: "#b91c1c", bg: "#fee2e2", label: "✗ Declined" }, pending: { color: C.primary, bg: C.greenBg, label: "Pending" } };

  return (
    <div style={overlay} onClick={onClose}>
      <div style={sheet} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ background: "#1e0a38", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#fff" }}>Quotes Received</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginTop: 3 }}>{job.title}</div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", borderRadius: 8, padding: "6px 10px", fontSize: 14, cursor: "pointer", fontWeight: 700 }}>✕</button>
        </div>

        <div style={{ padding: "14px 14px 0" }}>
          {jobBids.length > 1 && (
            <div style={{ marginBottom: 18, padding: "10px 12px", borderRadius: 14, background: "#eef2ff", border: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: C.text, marginBottom: 8 }}>Compare vendor quotes</div>
              <div style={{ display: "grid", gap: 8 }}>
                {sortedBids.slice(0, 3).map((bid, index) => (
                  <div key={bid.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 12, background: "#fff", border: "1px solid rgba(109,40,217,0.12)" }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{bid.vendorName}</div>
                      <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{bid.timeline}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 14, fontWeight: 800, color: C.primary }}>${bid.amount}</div>
                      <div style={{ fontSize: 10, color: C.muted, marginTop: 2 }}>
                        {index === 0 ? "Lowest quote" : index === 1 ? "2nd lowest" : "3rd lowest"}
                      </div>
                    </div>
                  </div>
                ))}
                {sortedBids.length > 3 && (
                  <div style={{ fontSize: 11, color: C.muted, textAlign: "right" }}>Showing top 3 lowest quotes for quick comparison.</div>
                )}
              </div>
            </div>
          )}
          {jobBids.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px", color: C.muted }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
              <div style={{ fontWeight: 700, color: C.text, marginBottom: 6 }}>No quotes yet</div>
              <div style={{ fontSize: 13 }}>Vendors will see your posting and submit quotes here.</div>
            </div>
          ) : jobBids.map(bid => {
            const st = statusStyle[bid.status] || statusStyle.pending;
            return (
              <div key={bid.id} style={{ background: "#fff", borderRadius: 16, padding: "16px", marginBottom: 12, border: bid.status === "accepted" ? "2px solid #16a34a" : `1px solid ${C.border}`, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
                {/* Vendor + status */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{bid.vendorName}</div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{bid.vendorCategory} · {bid.sentAt}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: st.color, background: st.bg, borderRadius: 100, padding: "3px 10px" }}>{st.label}</span>
                </div>

                {/* Quote details */}
                <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
                  <div style={{ flex: 1, background: C.greenBg, borderRadius: 10, padding: "10px 12px", textAlign: "center" }}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: C.primary }}>${bid.amount}</div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>Quote</div>
                  </div>
                  <div style={{ flex: 1, background: "#fef3c7", borderRadius: 10, padding: "10px 12px", textAlign: "center" }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#92400e" }}>{bid.timeline}</div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>Timeline</div>
                  </div>
                </div>

                {/* Message */}
                <div style={{ fontSize: 13, color: C.text, lineHeight: 1.6, background: "#fafaf8", borderRadius: 10, padding: "10px 12px", marginBottom: bid.terms ? 8 : 12 }}>
                  <SecureText>{bid.message}</SecureText>
                </div>
                {bid.terms && (
                  <div style={{ fontSize: 12, color: C.muted, background: "#f5f3ff", borderRadius: 8, padding: "8px 12px", marginBottom: 12 }}>
                    <b>Terms:</b> <SecureText>{bid.terms}</SecureText>
                  </div>
                )}

                {/* Actions */}
                {bid.status === "pending" && !hasAccepted && (
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => onAccept(bid.id)} style={{ flex: 1, padding: "10px", background: "#166534", color: "#fff", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>✓ Accept</button>
                    <button onClick={() => onMessage(bid)} style={{ flex: 1, padding: "10px", background: C.greenBg, color: C.primary, border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>💬 Message</button>
                    <button onClick={() => onDecline(bid.id)} style={{ padding: "10px 14px", background: "#fee2e2", color: "#b91c1c", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>✗</button>
                  </div>
                )}
                {bid.status === "accepted" && (
                  <>
                    {schedule ? (
                      <div style={{ marginBottom: 14, padding: "12px 14px", borderRadius: 14, background: "#ecfdf5", border: "1px solid #d1fae5" }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#0f766e" }}>Scheduled</div>
                        <div style={{ fontSize: 14, color: C.text, marginTop: 4 }}>{schedule.date} @ {schedule.time}</div>
                        <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>With {schedule.vendorName}</div>
                      </div>
                    ) : (
                      <button onClick={() => onRequestSchedule(bid)} style={{ width: "100%", padding: "10px", background: "#10b981", color: "#fff", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>📅 Schedule Project</button>
                    )}
                    <button onClick={() => onMessage(bid)} style={{ width: "100%", padding: "10px", background: C.primary, color: "#fff", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", marginTop: 8 }}>💬 Message Vendor</button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ScheduleModal({ job, bid, onSchedule, onClose }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const overlay = { position: "fixed", inset: 0, background: "rgba(15,5,30,0.75)", zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" };
  const sheet = { background: "#fff", borderRadius: 20, width: "100%", maxWidth: 420, padding: "22px 20px 26px", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", fontFamily: "system-ui, sans-serif" };
  const inp = { width: "100%", boxSizing: "border-box", padding: "12px 14px", fontSize: 15, border: `1.5px solid ${C.border}`, borderRadius: 12, fontFamily: "inherit", outline: "none", color: C.text, background: "#fafaf8", marginBottom: 14 };

  return (
    <div style={overlay} onClick={onClose}>
      <div style={sheet} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: C.text }}>Schedule {job.title}</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>Confirm a date and time with {bid.vendorName}.</div>
          </div>
          <button onClick={onClose} style={{ background: C.greenBg, border: "none", borderRadius: 9, padding: "8px 10px", fontSize: 14, cursor: "pointer", color: C.primary, fontWeight: 700 }}>✕</button>
        </div>
        <label style={{ fontSize: 12, fontWeight: 700, color: C.text, marginBottom: 6, display: "block" }}>Choose a date</label>
        <input type="date" style={inp} value={date} onChange={e => setDate(e.target.value)} />
        <label style={{ fontSize: 12, fontWeight: 700, color: C.text, marginBottom: 6, display: "block" }}>Choose a time</label>
        <input type="time" style={inp} value={time} onChange={e => setTime(e.target.value)} />
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 14 }}>This schedule is visible to both customer and vendor once confirmed.</div>
        <button onClick={() => {
          if (!date || !time) return alert("Please select both a date and time.");
          onSchedule({ jobId: job.id, vendorName: bid.vendorName, date, time });
        }} style={{ width: "100%", padding: "14px", background: C.primary, color: "#fff", border: "none", borderRadius: 13, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Confirm Schedule</button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  JOB BOARD (shared by customer + vendor)
// ══════════════════════════════════════════════════════════
function JobBoardFeed({ isVendor = false, jobs, onPostJob, bids, onBid, onAcceptBid, onDeclineBid, onDeclineJob, declinedJobs = [], vendorInfo, onMessage, defaultCategory = "All", userTier = "guest", onUpgrade = () => {} }) {
  const [statusTab, setStatusTab] = useState("open");
  const [filter, setFilter] = useState(defaultCategory);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [showPostForm, setShowPostForm] = useState(false);
  const [postForm, setPostForm] = useState({ title: "", category: "", city: "", budget: "", urgency: "", description: "" });
  const [bidTarget, setBidTarget] = useState(null);
  const [viewBidsFor, setViewBidsFor] = useState(null);
  const [msgBid, setMsgBid] = useState(null);
  const [scheduleModal, setScheduleModal] = useState(null);
  const [jobSchedules, setJobSchedules] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [sessionBidCount, setSessionBidCount] = useState(0);
  const [tierGateMsg, setTierGateMsg] = useState(null);

  // Tier helpers
  const postLimit   = JOB_POST_LIMITS[userTier]  ?? 0;
  const bidLimit    = BID_SESSION_LIMITS[userTier] ?? 0;
  const myActiveJobs = jobs.filter(j => j.mine).length;
  const canPost     = can(userTier, "postJob") && myActiveJobs < postLimit;
  const canDetail   = can(userTier, "viewJobDetail");
  const canSearch   = can(userTier, "searchBoard");
  const canBid      = can(userTier, "bidOnJob") && sessionBidCount < bidLimit;
  const isFeatured  = can(userTier, "featuredBoard");

  function requireTier(minTier, msg) {
    setTierGateMsg(msg);
    return false;
  }

  function tryOpenDetail(job) {
    if (!canDetail) { requireTier("basic", `Upgrade to Basic to view full job details.`); return; }
    setSelectedJob(job);
  }

  function myBidsForJob(jobId) {
    return isVendor && vendorInfo ? bids.filter(b => b.jobId === jobId && b.vendorName === vendorInfo.businessName) : [];
  }

  function handleSchedule(schedule) {
    setJobSchedules(prev => [...prev.filter(s => s.jobId !== schedule.jobId), schedule]);
  }

  function getJobStatus(job) {
    const accepted = bids.find(b => b.jobId === job.id && b.status === "accepted");
    const scheduled = jobSchedules.find(s => s.jobId === job.id);
    if (scheduled) return "completed";
    if (accepted) return "inprogress";
    return "open";
  }

  function parseBudget(b) {
    if (!b) return 0;
    const n = parseInt(b.replace(/[^0-9]/g, ""));
    return isNaN(n) ? 0 : n;
  }

  const urgencyOrder = { "ASAP": 0, "This week": 1, "This weekend": 2, "Within 2 weeks": 3, "Next month": 4, "Flexible": 5, "Recurring": 6 };

  const filtered = jobs
    .filter(j => !declinedJobs.includes(j.id))
    .filter(j => filter === "All" || j.category === filter)
    .filter(j => {
      if (!canSearch) return true; // guests see all, just can't filter
      const q = search.toLowerCase();
      return !q || j.title.toLowerCase().includes(q) || (j.description || "").toLowerCase().includes(q) || (j.city || "").toLowerCase().includes(q);
    })
    .filter(j => getJobStatus(j) === statusTab)
    .sort((a, b) => {
      // Featured/premium jobs always pin to top
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      if (sort === "budget_hi") return parseBudget(b.budget) - parseBudget(a.budget);
      if (sort === "budget_lo") return parseBudget(a.budget) - parseBudget(b.budget);
      if (sort === "urgent") return (urgencyOrder[a.urgency] ?? 9) - (urgencyOrder[b.urgency] ?? 9);
      return b.id - a.id; // newest
    });

  const statusCounts = {
    open:       jobs.filter(j => !declinedJobs.includes(j.id) && getJobStatus(j) === "open").length,
    inprogress: jobs.filter(j => !declinedJobs.includes(j.id) && getJobStatus(j) === "inprogress").length,
    completed:  jobs.filter(j => !declinedJobs.includes(j.id) && getJobStatus(j) === "completed").length,
  };

  const p = {
    wrap: { padding: "0 0 16px" },
    statusBar: { display: "flex", borderBottom: `1px solid ${C.border}`, background: C.surface },
    statusBtn: (active) => ({ flex: 1, padding: "11px 4px", border: "none", background: "transparent", color: active ? C.primary : C.muted, fontSize: 12, fontWeight: active ? 700 : 500, cursor: "pointer", fontFamily: "inherit", borderBottom: active ? `2px solid ${C.primary}` : "2px solid transparent", transition: "all 0.15s" }),
    searchRow: { padding: "10px 16px 0", display: "flex", gap: 8 },
    searchInput: { flex: 1, padding: "9px 13px", fontSize: 13, border: `1.5px solid ${C.border}`, borderRadius: 10, fontFamily: "inherit", outline: "none", color: C.text, background: C.surface },
    sortSelect: { padding: "9px 10px", fontSize: 12, border: `1.5px solid ${C.border}`, borderRadius: 10, fontFamily: "inherit", outline: "none", color: C.text, background: C.surface, cursor: "pointer" },
    filterRow: { display: "flex", gap: 8, padding: "10px 16px 0", overflowX: "auto", scrollbarWidth: "none" },
    chip: (active) => ({ whiteSpace: "nowrap", padding: "6px 13px", borderRadius: 100, border: active ? "none" : `1.5px solid ${C.border}`, background: active ? C.primary : C.surface, color: active ? "#fff" : C.muted, fontSize: 12, fontFamily: "inherit", fontWeight: active ? 600 : 500, cursor: "pointer", flexShrink: 0 }),
    postBtn: { margin: "12px 16px 4px", width: "calc(100% - 32px)", padding: "13px", background: C.gold, color: "#fff", border: "none", borderRadius: 13, fontSize: 15, fontFamily: "inherit", fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 14px rgba(217,119,6,0.3)" },
    card: { background: C.surface, margin: "10px 16px 0", borderRadius: 16, padding: "14px 16px", boxShadow: "0 2px 8px rgba(0,0,0,0.05)", border: `1px solid ${C.border}`, cursor: "pointer" },
    cardTop: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 },
    title: { fontSize: 15, fontWeight: 700, color: C.text, flex: 1, lineHeight: 1.3 },
    urgencyBadge: { fontSize: 11, fontWeight: 700, color: "#b45309", background: "#fef3c7", borderRadius: 100, padding: "3px 8px", whiteSpace: "nowrap", marginLeft: 8 },
    desc: { fontSize: 13, color: C.muted, lineHeight: 1.5, marginBottom: 8, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" },
    metaRow: { display: "flex", flexWrap: "wrap", gap: 6 },
    tag: { fontSize: 11, fontWeight: 600, background: C.greenBg, color: C.primary, borderRadius: 6, padding: "3px 8px" },
    formCard: { background: C.surface, margin: "12px 16px 0", borderRadius: 16, padding: "18px", border: `1.5px solid ${C.border}`, boxShadow: "0 2px 10px rgba(0,0,0,0.06)" },
    label: { fontSize: 12, fontWeight: 600, color: C.text, display: "block", marginBottom: 5 },
    inp: { width: "100%", boxSizing: "border-box", padding: "11px 13px", fontSize: 14, border: `1.5px solid ${C.border}`, borderRadius: 11, fontFamily: "inherit", outline: "none", color: C.text, background: "#fafaf8", marginBottom: 12 },
    row: { display: "flex", gap: 10 },
    // Detail screen
    detail: { position: "fixed", inset: 0, background: C.bg, zIndex: 200, maxWidth: 430, margin: "0 auto", display: "flex", flexDirection: "column", overflowY: "auto" },
    detailHeader: { background: "#1e0a38", padding: "16px 20px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 1 },
    detailBack: { background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", color: "#fff", borderRadius: 10, padding: "6px 10px", fontSize: 16, cursor: "pointer", fontFamily: "inherit" },
    detailTitle: { fontSize: 17, fontWeight: 800, color: "#fff", flex: 1, lineHeight: 1.3 },
    detailBody: { padding: "20px 16px", flex: 1 },
    detailSection: { fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8, marginTop: 18 },
    detailDesc: { fontSize: 14, color: C.text, lineHeight: 1.7, background: C.surface, borderRadius: 12, padding: "14px", border: `1px solid ${C.border}` },
    detailActions: { padding: "16px", borderTop: `1px solid ${C.border}`, background: C.surface, position: "sticky", bottom: 0 },
  };

  function submitPost() {
    if (!postForm.title.trim() || !postForm.category) return alert("Title and category are required.");
    onPostJob({ ...postForm, id: Date.now(), postedBy: "You", postedAgo: "Just now", bids: 0, verified: true, mine: true, featured: isFeatured });
    setPostForm({ title: "", category: "", city: "", budget: "", urgency: "", description: "" });
    setShowPostForm(false);
  }

  // ── Job Detail Screen ──────────────────────────────────
  if (selectedJob) {
    const job = selectedJob;
    const jobBidCount = bids.filter(b => b.jobId === job.id).length;
    const accepted = bids.find(b => b.jobId === job.id && b.status === "accepted");
    const myBids = myBidsForJob(job.id);
    const bidCount = myBids.length;
    const declinedByMe = declinedJobs.includes(job.id);
    const hasAcceptedMyBid = myBids.some(b => b.status === "accepted");

    return (
      <div style={p.detail}>
        {bidTarget && <BidQuoteModal job={bidTarget} vendorInfo={vendorInfo} currentBidCount={vendorInfo ? myBidsForJob(bidTarget.id).length : 0} onSubmit={(bid) => { onBid(bid); setBidTarget(null); setSelectedJob(null); }} onClose={() => setBidTarget(null)} />}
        {viewBidsFor && <BidListModal job={viewBidsFor} bids={bids} schedules={jobSchedules} onAccept={onAcceptBid} onDecline={onDeclineBid} onMessage={(bid) => { setMsgBid(bid); setViewBidsFor(null); }} onRequestSchedule={(bid) => { setScheduleModal({ job: viewBidsFor, bid }); setViewBidsFor(null); }} onClose={() => setViewBidsFor(null)} />}
        {scheduleModal && <ScheduleModal job={scheduleModal.job} bid={scheduleModal.bid} onSchedule={(data) => { handleSchedule(data); setScheduleModal(null); }} onClose={() => setScheduleModal(null)} />}
        {msgBid && <InAppMessageModal vendor={{ name: msgBid.vendorName }} onClose={() => setMsgBid(null)} />}

        <div style={p.detailHeader}>
          <button style={p.detailBack} onClick={() => setSelectedJob(null)}>←</button>
          <div style={p.detailTitle}>{job.title}</div>
          {job.urgency && <span style={{ fontSize: 11, fontWeight: 700, color: "#fbbf24", background: "rgba(251,191,36,0.15)", borderRadius: 100, padding: "4px 10px", whiteSpace: "nowrap" }}>⏱ {job.urgency}</span>}
        </div>

        <div style={p.detailBody}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 4 }}>
            <span style={p.tag}>{job.category}</span>
            {job.city && <span style={p.tag}>📍 {job.city}{job.state ? `, ${job.state}` : ""}</span>}
            {job.budget && <span style={p.tag}>💰 {job.budget}</span>}
            {job.verified && <span style={{ ...p.tag, background: "#ede9fe", color: C.primary }}>✦ Verified Client</span>}
            {accepted && <span style={{ ...p.tag, background: "#dcfce7", color: "#166534" }}>✓ Quote Accepted</span>}
          </div>

          <div style={p.detailSection}>Description</div>
          <div style={p.detailDesc}>{job.description || "No description provided."}</div>

          <div style={p.detailSection}>Job Info</div>
          <div style={{ background: C.surface, borderRadius: 12, border: `1px solid ${C.border}`, overflow: "hidden" }}>
            {[
              ["Posted by", job.postedBy],
              ["Posted", job.postedAgo],
              ["Urgency", job.urgency || "—"],
              ["Budget", job.budget || "—"],
              ["Location", job.city ? `${job.city}${job.state ? `, ${job.state}` : ""}` : "—"],
              ["Quotes received", `${jobBidCount} quote${jobBidCount !== 1 ? "s" : ""}`],
            ].map(([label, value]) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "11px 14px", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 13, color: C.muted }}>{label}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={p.detailActions}>
          {isVendor && !declinedByMe && !hasAcceptedMyBid && (
            <div style={{ display: "flex", gap: 10 }}>
              {!can(userTier, "bidOnJob") ? (
                <button onClick={() => setTierGateMsg("Upgrade to Basic to send quotes on jobs.")} style={{ flex: 1, padding: "13px", border: "none", borderRadius: 12, background: "#78716c", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  🔒 Send Quote
                </button>
              ) : sessionBidCount >= bidLimit ? (
                <div style={{ flex: 1, padding: "13px", borderRadius: 12, background: "#fef3c7", color: "#92400e", fontSize: 13, fontWeight: 600, textAlign: "center" }}>
                  Daily quote limit reached · {TIERS[userTier]?.label} ({bidLimit}/day)
                </div>
              ) : (
                <button onClick={() => { setBidTarget(job); setSessionBidCount(c => c + 1); }} disabled={bidCount >= MAX_BIDS_PER_VENDOR} style={{ flex: 1, padding: "13px", border: "none", borderRadius: 12, background: bidCount >= MAX_BIDS_PER_VENDOR ? "#bdbdbd" : C.primary, color: "#fff", fontSize: 15, fontWeight: 700, cursor: bidCount >= MAX_BIDS_PER_VENDOR ? "not-allowed" : "pointer", fontFamily: "inherit" }}>
                  {bidCount === 0 ? `Send Quote (${bidLimit - sessionBidCount} left)` : bidCount >= MAX_BIDS_PER_VENDOR ? "Max Quotes Sent" : "Send Another Quote"}
                </button>
              )}
              {bidCount === 0 && can(userTier, "bidOnJob") && <button onClick={() => { onDeclineJob(job.id); setSelectedJob(null); }} style={{ padding: "13px 18px", border: `1.5px solid ${C.border}`, borderRadius: 12, background: "#fff", color: C.muted, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Decline</button>}
            </div>
          )}
          {isVendor && declinedByMe && <div style={{ textAlign: "center", fontSize: 14, color: "#9ca3af", fontWeight: 600 }}>You declined this job</div>}
          {isVendor && hasAcceptedMyBid && <div style={{ textAlign: "center", fontSize: 14, color: "#166534", fontWeight: 700, background: "#dcfce7", borderRadius: 12, padding: "13px" }}>✓ Your quote was accepted!</div>}
          {!isVendor && job.mine && (
            <button onClick={() => setViewBidsFor(job)} style={{ width: "100%", padding: "13px", border: "none", borderRadius: 12, background: jobBidCount > 0 ? C.primary : C.greenBg, color: jobBidCount > 0 ? "#fff" : C.muted, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              {jobBidCount > 1 ? `Compare ${jobBidCount} Quotes` : jobBidCount === 1 ? "View 1 Quote" : "Awaiting Quotes"}
            </button>
          )}
          {!isVendor && !job.mine && userTier === "guest" && (
            <div style={{ background: "#f5f3ff", border: "1.5px solid #ddd6fe", borderRadius: 12, padding: "14px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#6d28d9", marginBottom: 4 }}>🔒 Create an account to post jobs or send quotes</div>
              <div style={{ fontSize: 11, color: "#7c3aed", opacity: 0.8 }}>You're viewing in demo mode — join free to engage</div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Board List ─────────────────────────────────────────
  return (
    <div style={p.wrap}>
      {bidTarget && <BidQuoteModal job={bidTarget} vendorInfo={vendorInfo} currentBidCount={vendorInfo ? myBidsForJob(bidTarget.id).length : 0} onSubmit={(bid) => { onBid(bid); setBidTarget(null); }} onClose={() => setBidTarget(null)} />}
      {viewBidsFor && <BidListModal job={viewBidsFor} bids={bids} schedules={jobSchedules} onAccept={onAcceptBid} onDecline={onDeclineBid} onMessage={(bid) => { setMsgBid(bid); setViewBidsFor(null); }} onRequestSchedule={(bid) => { setScheduleModal({ job: viewBidsFor, bid }); setViewBidsFor(null); }} onClose={() => setViewBidsFor(null)} />}
      {scheduleModal && <ScheduleModal job={scheduleModal.job} bid={scheduleModal.bid} onSchedule={(data) => { handleSchedule(data); setScheduleModal(null); }} onClose={() => setScheduleModal(null)} />}
      {msgBid && <InAppMessageModal vendor={{ name: msgBid.vendorName }} onClose={() => setMsgBid(null)} />}

      {/* Tier Gate Upgrade Overlay */}
      {tierGateMsg && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 300, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={() => setTierGateMsg(null)}>
          <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "28px 24px 36px", width: "100%", maxWidth: 430 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 28, textAlign: "center", marginBottom: 8 }}>🔒</div>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#1e0a38", textAlign: "center", marginBottom: 8 }}>Feature Locked</div>
            <div style={{ fontSize: 14, color: "#78716c", textAlign: "center", lineHeight: 1.6, marginBottom: 20 }}>{tierGateMsg}</div>
            <button onClick={() => { setTierGateMsg(null); onUpgrade(); }} style={{ width: "100%", padding: "14px", background: "#d97706", color: "#fff", border: "none", borderRadius: 13, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", marginBottom: 10 }}>
              Upgrade My Account
            </button>
            <button onClick={() => setTierGateMsg(null)} style={{ width: "100%", padding: "12px", background: "none", border: "1.5px solid #e7e5e4", color: "#78716c", borderRadius: 13, fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              Maybe Later
            </button>
          </div>
        </div>
      )}

      {/* Demo mode banner for guests */}
      {userTier === "guest" && (
        <div style={{ margin: "10px 16px 0", background: "linear-gradient(135deg, #f5f3ff, #ede9fe)", border: "1.5px solid #c4b5fd", borderRadius: 12, padding: "11px 14px", display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 18 }}>👁️</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#6d28d9" }}>Demo Mode — View Only</div>
            <div style={{ fontSize: 11, color: "#7c3aed", marginTop: 1 }}>You can browse all jobs. Create a free account to post or bid.</div>
          </div>
        </div>
      )}

      {/* Status Tabs */}
      <div style={p.statusBar}>
        {[["open", "Open", statusCounts.open], ["inprogress", "In Progress", statusCounts.inprogress], ["completed", "Completed", statusCounts.completed]].map(([id, label, count]) => (
          <button key={id} style={p.statusBtn(statusTab === id)} onClick={() => setStatusTab(id)}>
            {label} {count > 0 && <span style={{ marginLeft: 4, background: statusTab === id ? C.primary : C.border, color: statusTab === id ? "#fff" : C.muted, borderRadius: 100, padding: "1px 6px", fontSize: 10, fontWeight: 700 }}>{count}</span>}
          </button>
        ))}
      </div>

      {/* Search + Sort — locked for guests */}
      {canSearch ? (
        <div style={p.searchRow}>
          <input style={p.searchInput} placeholder="Search jobs..." value={search} onChange={e => setSearch(e.target.value)} />
          <select style={p.sortSelect} value={sort} onChange={e => setSort(e.target.value)}>
            <option value="newest">Newest</option>
            <option value="budget_hi">Budget ↑</option>
            <option value="budget_lo">Budget ↓</option>
            <option value="urgent">Most Urgent</option>
          </select>
        </div>
      ) : (
        <div style={{ margin: "10px 16px 0", padding: "10px 14px", background: "#fef3c7", borderRadius: 10, display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 16 }}>🔒</span>
          <span style={{ fontSize: 13, color: "#92400e", flex: 1 }}>Search & sort unlocked at Basic (free)</span>
          <button onClick={() => setTierGateMsg("Create a free account to search and sort the job board.")} style={{ fontSize: 12, fontWeight: 700, color: "#d97706", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", padding: 0 }}>Upgrade →</button>
        </div>
      )}

      {/* Category Chips */}
      <div style={p.filterRow}>
        {["All", ...categories.slice(1)].map(c => (
          <button key={c} style={p.chip(filter === c)} onClick={() => setFilter(c)}>{c}</button>
        ))}
      </div>

      {/* Post a Job — gated by tier */}
      {!isVendor && (
        canPost ? (
          <>
            <button style={p.postBtn} onClick={() => setShowPostForm(s => !s)}>
              {showPostForm ? "✕ Cancel" : `+ Post a Job${postLimit !== Infinity ? ` (${postLimit - myActiveJobs} left)` : ""}`}
            </button>
            {isFeatured && !showPostForm && (
              <div style={{ textAlign: "center", fontSize: 11, color: "#b45309", fontWeight: 600, marginTop: 4 }}>👑 Your posts will be pinned at the top</div>
            )}
          </>
        ) : userTier === "guest" ? (
          <button style={{ ...p.postBtn, background: "#78716c" }} onClick={() => setTierGateMsg("Create a free Basic account to post jobs.")}>
            🔒 Post a Job
          </button>
        ) : myActiveJobs >= postLimit ? (
          <div style={{ margin: "12px 16px 4px", padding: "13px", background: "#fef3c7", borderRadius: 13, textAlign: "center", fontSize: 13, color: "#92400e", fontWeight: 600 }}>
            Job limit reached · {TIERS[userTier]?.label} allows {postLimit} active jobs · <span style={{ textDecoration: "underline", cursor: "pointer" }} onClick={() => setTierGateMsg("Upgrade to post more jobs at once.")}>Upgrade</span>
          </div>
        ) : null
      )}

      {showPostForm && (
        <div style={p.formCard}>
          <div style={{ fontSize: 15, fontWeight: 800, color: C.text, marginBottom: 14 }}>Post a New Job</div>
          <label style={p.label}>Job Title *</label>
          <input style={p.inp} placeholder="e.g. Fix leaky faucet" value={postForm.title} onChange={e => setPostForm(f => ({ ...f, title: e.target.value }))} />
          <label style={p.label}>Category *</label>
          <select style={p.inp} value={postForm.category} onChange={e => setPostForm(f => ({ ...f, category: e.target.value }))}>
            <option value="">Select category...</option>
            {categories.slice(1).map(c => <option key={c}>{c}</option>)}
          </select>
          <div style={p.row}>
            <div style={{ flex: 1 }}><label style={p.label}>City</label><input style={p.inp} placeholder="City" value={postForm.city} onChange={e => setPostForm(f => ({ ...f, city: e.target.value }))} /></div>
            <div style={{ flex: 1 }}><label style={p.label}>Budget</label><input style={p.inp} placeholder="$100–$200" value={postForm.budget} onChange={e => setPostForm(f => ({ ...f, budget: e.target.value }))} /></div>
          </div>
          <label style={p.label}>Urgency</label>
          <select style={p.inp} value={postForm.urgency} onChange={e => setPostForm(f => ({ ...f, urgency: e.target.value }))}>
            <option value="">Select urgency...</option>
            {["ASAP", "This week", "This weekend", "Within 2 weeks", "Next month", "Flexible", "Recurring"].map(u => <option key={u}>{u}</option>)}
          </select>
          <label style={p.label}>Description</label>
          <textarea style={{ ...p.inp, resize: "vertical", minHeight: 80 }} placeholder="Describe the job in detail..." value={postForm.description} onChange={e => setPostForm(f => ({ ...f, description: e.target.value }))} />
          <button style={{ width: "100%", padding: "13px", background: C.primary, color: "#fff", border: "none", borderRadius: 12, fontSize: 15, fontFamily: "inherit", fontWeight: 700, cursor: "pointer" }} onClick={submitPost}>Post Job</button>
          <button style={{ width: "100%", padding: "11px", background: "none", border: `1.5px solid ${C.border}`, color: C.muted, borderRadius: 12, fontSize: 14, fontFamily: "inherit", cursor: "pointer", marginTop: 8 }} onClick={() => setShowPostForm(false)}>Cancel</button>
        </div>
      )}

      <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase", padding: "12px 16px 4px" }}>
        {filtered.length} {statusTab === "open" ? "Open" : statusTab === "inprogress" ? "In Progress" : "Completed"} Jobs
      </div>

      {filtered.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 24px", color: C.muted, fontSize: 14 }}>
          {search ? "No jobs match your search." : `No ${statusTab === "open" ? "open" : statusTab === "inprogress" ? "in-progress" : "completed"} jobs yet.`}
        </div>
      )}

      {filtered.map(job => {
        const jobBidCount = bids.filter(b => b.jobId === job.id).length;
        const accepted = bids.find(b => b.jobId === job.id && b.status === "accepted");
        const myBids = myBidsForJob(job.id);
        const hasAcceptedMyBid = myBids.some(b => b.status === "accepted");
        const isFeaturedJob = job.featured;
        return (
          <div key={job.id} style={{ ...p.card, borderColor: isFeaturedJob ? "#fcd34d" : accepted ? "#bbf7d0" : C.border, borderWidth: isFeaturedJob ? 2 : 1 }} onClick={() => tryOpenDetail(job)}>
            {isFeaturedJob && (
              <div style={{ fontSize: 11, fontWeight: 700, color: "#b45309", background: "#fef3c7", borderRadius: 6, padding: "3px 8px", marginBottom: 8, display: "inline-block" }}>👑 Featured</div>
            )}
            <div style={p.cardTop}>
              <div style={p.title}>{job.title}</div>
              {job.urgency && <span style={p.urgencyBadge}>⏱ {job.urgency}</span>}
            </div>
            {!canDetail && (
              <div style={{ fontSize: 12, color: "#78716c", background: "#f5f5f4", borderRadius: 8, padding: "6px 10px", marginBottom: 8 }}>
                🔒 Upgrade to Basic to view full details
              </div>
            )}
            {job.description && canDetail && <div style={p.desc}>{job.description}</div>}
            <div style={p.metaRow}>
              <span style={p.tag}>{job.category}</span>
              {job.city && <span style={p.tag}>📍 {job.city}</span>}
              {job.budget && canDetail && <span style={p.tag}>💰 {job.budget}</span>}
              {job.verified && <span style={{ ...p.tag, background: "#ede9fe", color: C.primary }}>✦ Verified Client</span>}
              {hasAcceptedMyBid && <span style={{ ...p.tag, background: "#dcfce7", color: "#166534" }}>✓ Accepted</span>}
            </div>
            <div style={{ marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12, color: C.muted }}>By <b>{job.postedBy}</b> · {job.postedAgo}</span>
              {canDetail
                ? <span style={{ fontSize: 12, fontWeight: 600, color: C.primary }}>{jobBidCount} quote{jobBidCount !== 1 ? "s" : ""} →</span>
                : <span style={{ fontSize: 12, fontWeight: 600, color: "#78716c" }}>🔒 View details →</span>
              }
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  VENDOR LOGIN SCREEN
// ══════════════════════════════════════════════════════════
function VendorLoginScreen({ onLogin, onBack }) {
  const [mode, setMode] = useState("login");
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    email: "", password: "", confirmPassword: "",
    businessName: "", category: "", businessPhone: "", businessDesc: "",
    firstName: "", lastName: "",
    address: "", city: "", state: "", zip: "",
    churchName: "", denomination: "", pastorName: "",
    agreeGuidelines: false, agreeTerms: false,
  });
  const [error, setError] = useState("");
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoverySent, setRecoverySent] = useState("");
  const [legalModal, setLegalModal] = useState(null);

  function set(f, v) { setForm(p => ({ ...p, [f]: v })); setError(""); setRecoverySent(""); }

  function handleRecovery(method) {
    if (method === "email" && !form.email.trim()) {
      setRecoverySent("");
      return setError("Enter your business email first, then choose Email Reset Link.");
    }
    setError("");
    setRecoverySent(method);
  }

  function handleLogin() {
    if (!form.email.trim()) return setError("Email is required.");
    if (!form.password)     return setError("Password is required.");
    onLogin({ businessName: "My Business", category: "Painter", email: form.email, state: "GA" });
  }

  function validate() {
    if (step === 1) {
      if (!form.businessName.trim())  return "Business name is required.";
      if (!form.category)             return "Please select a service category.";
      if (!form.businessPhone.trim()) return "Business phone is required.";
    }
    if (step === 2) {
      if (!form.firstName.trim())  return "First name is required.";
      if (!form.lastName.trim())   return "Last name is required.";
      if (!form.email.trim())      return "Email is required.";
      if (!form.password)          return "Password is required.";
      if (form.password.length < 6) return "Password must be at least 6 characters.";
      if (form.password !== form.confirmPassword) return "Passwords do not match.";
    }
    if (step === 3) {
      if (!form.address.trim()) return "Street address is required.";
      if (!form.city.trim())    return "City is required.";
      if (!form.state.trim())   return "State is required.";
      if (!form.zip.trim())     return "ZIP code is required.";
    }
    if (step === 4) {
      if (!form.churchName.trim()) return "Church name is required.";
      if (!form.denomination)      return "Please select a denomination.";
      if (!form.pastorName.trim()) return "Pastor's name is required.";
    }
    if (step === 5) {
      if (!form.agreeGuidelines) return "You must agree to the Community Guidelines.";
      if (!form.agreeTerms)      return "You must agree to the Terms of Service.";
    }
    return null;
  }

  function next() {
    const err = validate();
    if (err) return setError(err);
    if (step < 5) { setStep(s => s + 1); setError(""); }
    else onLogin({ businessName: form.businessName, category: form.category, email: form.email, state: form.state });
  }

  function back() {
    if (step > 1) { setStep(s => s - 1); setError(""); }
    else { setMode("login"); setStep(1); setError(""); }
  }

  const stepTitles = ["Business Information", "Owner Information", "Business Address", "Faith & Church", "Community Agreement"];

  const vl = {
    wrap: { fontFamily: "system-ui, sans-serif", background: "#1e0a38", height: "100svh", overflow: "hidden", maxWidth: 430, margin: "0 auto", display: "flex", flexDirection: "column", boxShadow: "0 0 60px rgba(0,0,0,0.2)" },
    glow1: { position: "absolute", top: 0, left: 0, right: 0, height: 300, backgroundImage: "radial-gradient(circle at 50% 0%, rgba(109,40,217,0.5) 0%, transparent 70%)", pointerEvents: "none" },
    header: { padding: "18px 20px", display: "flex", alignItems: "center", gap: 12, position: "relative", zIndex: 1 },
    backBtn: { background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", color: "#fff", borderRadius: 10, padding: "6px 10px", fontSize: 16, cursor: "pointer", fontFamily: "inherit" },
    brand: { fontSize: 16, fontWeight: 800, color: "#d97706" },
    brandSub: { fontSize: 11, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.06em" },
    heroSection: { padding: "16px 24px 20px", position: "relative", zIndex: 1, textAlign: "center" },
    icon: { fontSize: 44, marginBottom: 8 },
    heroTitle: { fontSize: 24, fontWeight: 900, color: "#fff", marginBottom: 4, letterSpacing: "-0.02em" },
    heroSub: { fontSize: 13, color: "rgba(255,255,255,0.5)", lineHeight: 1.5 },
    sheet: { flex: 1, background: "#f5f3ff", borderRadius: "24px 24px 0 0", padding: "24px 20px 40px", overflowY: "auto" },
    toggle: { display: "flex", background: "#ede9fe", borderRadius: 12, padding: 4, marginBottom: 22 },
    toggleBtn: (active) => ({ flex: 1, padding: "10px 6px", border: "none", borderRadius: 9, background: active ? "#6d28d9" : "transparent", color: active ? "#fff" : "#78716c", fontSize: 13, fontWeight: active ? 700 : 500, cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s" }),
    stepLabel: { fontSize: 11, fontWeight: 700, color: "#6d28d9", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 },
    stepTitle: { fontSize: 20, fontWeight: 800, color: "#1e0a38", marginBottom: 16 },
    label: { fontSize: 12, fontWeight: 600, color: "#1e0a38", display: "block", marginBottom: 5 },
    input: { width: "100%", boxSizing: "border-box", padding: "12px 14px", fontSize: 15, border: "1.5px solid #ddd6fe", borderRadius: 12, fontFamily: "inherit", outline: "none", color: "#1e0a38", background: "#fff", marginBottom: 14 },
    row: { display: "flex", gap: 10 },
    half: { flex: 1 },
    error: { background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: "#b91c1c" },
    btn: { width: "100%", padding: "14px", background: "#6d28d9", color: "#fff", border: "none", borderRadius: 13, fontSize: 16, fontFamily: "inherit", fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 14px rgba(109,40,217,0.35)" },
    checkRow: { display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 14 },
    checkbox: { marginTop: 2, width: 18, height: 18, cursor: "pointer", accentColor: "#6d28d9" },
    checkLabel: { fontSize: 13, color: "#1e0a38", lineHeight: 1.5, cursor: "pointer" },
    checkLink: { color: "#6d28d9", fontWeight: 600 },
    divider: { textAlign: "center", fontSize: 12, color: "#9ca3af", margin: "18px 0 12px" },
    recoveryPanel: {
      background: "#fff", border: "1px solid #ddd6fe", borderRadius: 12,
      padding: "14px", margin: "12px 0 16px", textAlign: "left",
      boxShadow: "0 8px 18px rgba(109,40,217,0.08)",
    },
    recoveryTitle: { fontSize: 14, fontWeight: 800, color: "#1e0a38", marginBottom: 4 },
    recoveryText: { fontSize: 12, color: "#78716c", lineHeight: 1.5, marginBottom: 12 },
    recoveryRow: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
    recoveryBtn: {
      padding: "10px", border: "1px solid #ddd6fe", borderRadius: 10,
      background: "#f5f3ff", color: "#6d28d9", fontSize: 12, fontWeight: 700,
      cursor: "pointer", fontFamily: "inherit",
    },
    recoverySuccess: {
      background: "#ecfdf5", border: "1px solid #bbf7d0", borderRadius: 10,
      padding: "10px 12px", color: "#047857", fontSize: 12, lineHeight: 1.5,
    },
  };

  return (
    <div style={vl.wrap}>
      {legalModal && <LegalDocModal docKey={legalModal.doc} onAgree={() => set(legalModal.field, true)} onClose={() => setLegalModal(null)} />}
      <div style={vl.glow1} />
      <div style={vl.header}>
        <button style={vl.backBtn} onClick={mode === "login" ? onBack : back}>←</button>
        <div>
          <div style={vl.brand}>Cherylé</div>
          <div style={vl.brandSub}>{mode === "login" ? "Vendor Portal" : `Step ${step} of 5 — ${stepTitles[step - 1]}`}</div>
        </div>
      </div>

      {mode === "register" && (
        <div style={{ background: "#2d1a4e", height: 4 }}>
          <div style={{ height: "100%", background: "linear-gradient(90deg,#6d28d9,#a855f7)", borderRadius: 4, transition: "width 0.4s", width: `${(step / 5) * 100}%` }} />
        </div>
      )}

      {mode === "login" && (
        <div style={vl.heroSection}>
          <div style={vl.icon}>🛠️</div>
          <div style={vl.heroTitle}>Cherylé</div>
          <div style={vl.heroSub}>Built from one need, designed for every need</div>
        </div>
      )}

      <div style={vl.sheet}>
        {mode === "login" && (
          <>
            <div style={vl.toggle}>
              <button style={vl.toggleBtn(mode === "login")} onClick={() => { setMode("login"); setStep(1); setError(""); }}>Sign In</button>
              <button style={vl.toggleBtn(mode === "register")} onClick={() => { setMode("register"); setStep(1); setError(""); }}>Create Business Account</button>
            </div>
            <label style={vl.label}>Email Address</label>
            <input style={vl.input} type="email" placeholder="you@business.com" value={form.email} onChange={e => set("email", e.target.value)} />
            <label style={vl.label}>Password</label>
            <input style={vl.input} type="password" placeholder="••••••••" value={form.password} onChange={e => set("password", e.target.value)} />
            {error && <div style={vl.error}>⚠️ {error}</div>}
            <button style={vl.btn} onClick={handleLogin}>Sign In to Back Office →</button>
            <div style={vl.divider}>
              <button
                type="button"
                onClick={() => { setRecoveryOpen(v => !v); setError(""); setRecoverySent(""); }}
                style={{ cursor: "pointer", color: "#6d28d9", fontWeight: 600, background: "none", border: "none", padding: 0, font: "inherit" }}
              >
                Forgot your password?
              </button>
            </div>
            {recoveryOpen && (
              <div style={vl.recoveryPanel}>
                <div style={vl.recoveryTitle}>Choose a recovery option</div>
                <div style={vl.recoveryText}>We can send a reset link to your business email or a recovery code to the phone number on your provider account.</div>
                {recoverySent ? (
                  <div style={vl.recoverySuccess}>
                    {recoverySent === "email"
                      ? `Password reset link queued for ${form.email.trim()}.`
                      : "Recovery code queued for the phone number on your provider account."}
                  </div>
                ) : (
                  <div style={vl.recoveryRow}>
                    <button type="button" style={vl.recoveryBtn} onClick={() => handleRecovery("email")}>Email Reset Link</button>
                    <button type="button" style={vl.recoveryBtn} onClick={() => handleRecovery("text")}>Text Recovery Code</button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {mode === "register" && (
          <>
            <div style={vl.stepLabel}>Step {step} of 5</div>
            <div style={vl.stepTitle}>{stepTitles[step - 1]}</div>

            {step === 1 && (
              <>
                <label style={vl.label}>Business Name *</label>
                <input style={vl.input} placeholder="e.g. David's Painting Co." value={form.businessName} onChange={e => set("businessName", e.target.value)} />
                <label style={vl.label}>Service Category *</label>
                <select style={vl.input} value={form.category} onChange={e => set("category", e.target.value)}>
                  <option value="">Select your trade...</option>
                  {categories.slice(1).map(c => <option key={c}>{c}</option>)}
                  <option>Other</option>
                </select>
                <label style={vl.label}>Business Phone *</label>
                <input style={vl.input} type="tel" placeholder="(   )   -    " value={form.businessPhone} onChange={e => set("businessPhone", e.target.value)} />
                <label style={vl.label}>Business Description (optional)</label>
                <textarea style={{ ...vl.input, resize: "vertical", minHeight: 80 }} placeholder="Describe your services..." value={form.businessDesc} onChange={e => set("businessDesc", e.target.value)} />
              </>
            )}

            {step === 2 && (
              <>
                <div style={vl.row}>
                  <div style={vl.half}>
                    <label style={vl.label}>First Name *</label>
                    <input style={vl.input} placeholder="First" value={form.firstName} onChange={e => set("firstName", e.target.value)} />
                  </div>
                  <div style={vl.half}>
                    <label style={vl.label}>Last Name *</label>
                    <input style={vl.input} placeholder="Last" value={form.lastName} onChange={e => set("lastName", e.target.value)} />
                  </div>
                </div>
                <label style={vl.label}>Email Address *</label>
                <input style={vl.input} type="email" placeholder="you@business.com" value={form.email} onChange={e => set("email", e.target.value)} />
                <label style={vl.label}>Password *</label>
                <input style={vl.input} type="password" placeholder="Min. 6 characters" value={form.password} onChange={e => set("password", e.target.value)} />
                <label style={vl.label}>Confirm Password *</label>
                <input style={vl.input} type="password" placeholder="••••••••" value={form.confirmPassword} onChange={e => set("confirmPassword", e.target.value)} />
              </>
            )}

            {step === 3 && (
              <>
                <label style={vl.label}>Street Address *</label>
                <input style={vl.input} placeholder="123 Main St" value={form.address} onChange={e => set("address", e.target.value)} />
                <label style={vl.label}>City *</label>
                <input style={vl.input} placeholder="City" value={form.city} onChange={e => set("city", e.target.value)} />
                <div style={vl.row}>
                  <div style={vl.half}>
                    <label style={vl.label}>State *</label>
                    <input style={vl.input} placeholder="TX" maxLength={2} value={form.state} onChange={e => set("state", e.target.value.toUpperCase())} />
                  </div>
                  <div style={vl.half}>
                    <label style={vl.label}>ZIP Code *</label>
                    <input style={vl.input} placeholder="75001" maxLength={10} value={form.zip} onChange={e => set("zip", e.target.value)} />
                  </div>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <label style={vl.label}>Church Name *</label>
                <input style={vl.input} placeholder="e.g. Grace Community Church" value={form.churchName} onChange={e => set("churchName", e.target.value)} />
                <label style={vl.label}>Denomination *</label>
                <select style={vl.input} value={form.denomination} onChange={e => set("denomination", e.target.value)}>
                  <option value="">Select denomination...</option>
                  {DENOMINATIONS.map(d => <option key={d}>{d}</option>)}
                </select>
                <label style={vl.label}>Pastor's Name *</label>
                <input style={vl.input} placeholder="Your pastor's full name" value={form.pastorName} onChange={e => set("pastorName", e.target.value)} />
              </>
            )}

            {step === 5 && (
              <>
                <div style={{ fontSize: 13, color: "#78716c", lineHeight: 1.5, marginBottom: 16 }}>
                  Please read and confirm each agreement below. You must scroll through the full document before you can accept.
                </div>

                {/* Community Guidelines */}
                <div style={{ background: "#fff", border: `1.5px solid ${form.agreeGuidelines ? "#86efac" : "#ddd6fe"}`, borderRadius: 14, padding: "14px 16px", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ width: 22, height: 22, borderRadius: 6, background: form.agreeGuidelines ? "#166534" : "#e5e7eb", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                      {form.agreeGuidelines && <span style={{ color: "#fff", fontSize: 13, fontWeight: 800 }}>✓</span>}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#1e0a38", marginBottom: 3 }}>Vendor Community Guidelines</div>
                      <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.5 }}>Covers professional conduct, licensing obligations, Christian integrity in business, and prohibited practices.</div>
                      <button
                        onClick={() => setLegalModal({ doc: "vendor_guidelines", field: "agreeGuidelines" })}
                        style={{ marginTop: 8, background: form.agreeGuidelines ? "#f0fdf4" : "#6d28d9", color: form.agreeGuidelines ? "#166534" : "#fff", border: form.agreeGuidelines ? "1px solid #86efac" : "none", borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                      >
                        {form.agreeGuidelines ? "✓ Agreed — Read Again" : "Read & Agree →"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Terms & Privacy */}
                <div style={{ background: "#fff", border: `1.5px solid ${form.agreeTerms ? "#86efac" : "#ddd6fe"}`, borderRadius: 14, padding: "14px 16px", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ width: 22, height: 22, borderRadius: 6, background: form.agreeTerms ? "#166534" : "#e5e7eb", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                      {form.agreeTerms && <span style={{ color: "#fff", fontSize: 13, fontWeight: 800 }}>✓</span>}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#1e0a38", marginBottom: 3 }}>Terms of Service & Privacy Policy</div>
                      <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.5 }}>Covers platform fees, subscription terms, service delivery obligations, data collection, and your legal rights.</div>
                      <button
                        onClick={() => setLegalModal({ doc: "vendor_terms", field: "agreeTerms" })}
                        style={{ marginTop: 8, background: form.agreeTerms ? "#f0fdf4" : "#6d28d9", color: form.agreeTerms ? "#166534" : "#fff", border: form.agreeTerms ? "1px solid #86efac" : "none", borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                      >
                        {form.agreeTerms ? "✓ Agreed — Read Again" : "Read & Agree →"}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {error && <div style={vl.error}>⚠️ {error}</div>}
            <button style={vl.btn} onClick={next}>{step < 5 ? "Next →" : "Create Business Account →"}</button>
          </>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  VENDOR BACK OFFICE
// ══════════════════════════════════════════════════════════
function VendorBackOffice({ vendor, onBack, bids, allJobPostings, onBid, onAcceptBid, onDeclineBid, onDeclineJob, onPostJob, onMessage, declinedJobs = [], jobSchedules = [], userTier = "verified", vendorTier = "starter", onUpgrade = () => {}, onUpgradeVendor = () => {}, reviews = [], onAddReview = () => {} }) {
  const [tab, setTab] = useState("dashboard");
  const [vendorReviewModal, setVendorReviewModal] = useState(null);
  const [claimedRewards, setClaimedRewards] = useState({});
  const [claimSuccess, setClaimSuccess] = useState(null);
  const [vendorPhoto, setVendorPhoto] = useState(null);
  const [vendorDocs, setVendorDocs] = useState({});
  const [docState, setDocState] = useState(vendor.state || "");

  const requiredDocs = getRequiredDocs(vendor.category, docState);
  const vendorBadge  = computeVendorBadge(vendorDocs, requiredDocs);
  const badge        = VERIFICATION_BADGES[vendorBadge];

  function uploadDoc(docId, file) {
    const reader = new FileReader();
    reader.onload = () => {
      setVendorDocs(prev => ({
        ...prev,
        [docId]: { fileName: file.name, status: "pending", dataUrl: reader.result },
      }));
    };
    reader.readAsDataURL(file);
  }

  // ── Calendar-quarter period ───────────────────────────────
  function getCurrentQuarter() {
    const now   = new Date();
    const month = now.getMonth();         // 0–11
    const year  = now.getFullYear();
    const q     = Math.floor(month / 3) + 1;           // 1–4
    const start = new Date(year, (q - 1) * 3, 1);
    const end   = new Date(year, q * 3, 0, 23, 59, 59, 999); // last ms of last day
    const daysLeft = Math.ceil((end - now) / (24 * 60 * 60 * 1000));
    const daysTotal = Math.ceil((end - start) / (24 * 60 * 60 * 1000));
    const deadlineStr = end.toLocaleDateString("en-US", { month: "long", day: "numeric" });
    return { q, year, label: `Q${q} ${year}`, start, end, daysLeft, daysTotal, deadlineStr };
  }

  const quarter = getCurrentQuarter();
  const periodStart    = quarter.start.getTime();
  const periodDaysLeft = quarter.daysLeft;
  const periodUrgent   = periodDaysLeft <= 14;

  // Only count reviews earned within this quarter
  const periodReviews = reviews.filter(r => r.timestamp && r.timestamp >= periodStart);

  function claimReward(perkId, rewardLabel) {
    setClaimedRewards(prev => ({ ...prev, [perkId]: Date.now() }));
    setClaimSuccess(rewardLabel);
    setTimeout(() => setClaimSuccess(null), 3000);
  }

  // Claims reset each quarter — a claim is valid only if made in the current quarter
  function rewardStatus(perkId) {
    const claimedAt = claimedRewards[perkId];
    if (!claimedAt || claimedAt < periodStart) return { claimed: false };
    return { claimed: true };
  }

  const vendorRequests = allJobPostings.filter(j => j.category === vendor.category && !declinedJobs.includes(j.id));
  const myBids = bids.filter(b => b.vendorName === vendor.businessName);
  const acceptedBids = myBids.filter(b => b.status === "accepted");
  const scheduledCount = jobSchedules.filter(s => s.vendorName === vendor.businessName).length;

  const statusCounts = {
    Active: acceptedBids.length,
    Pending: vendorRequests.length,
    Completed: scheduledCount,
  };

  const v = {
    wrap: { fontFamily: "system-ui, sans-serif", background: C.bg, height: "100svh", overflow: "hidden", maxWidth: 430, margin: "0 auto", boxShadow: "0 0 60px rgba(0,0,0,0.12)", display: "flex", flexDirection: "column" },
    header: { background: "#1e0a38", padding: "16px 20px", display: "flex", alignItems: "center", gap: 12, position: "relative", overflow: "hidden" },
    headerGlow: { position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle at 80% 50%, rgba(109,40,217,0.4) 0%, transparent 60%)", pointerEvents: "none" },
    backBtn: { background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", color: "#fff", borderRadius: 10, padding: "6px 10px", fontSize: 16, cursor: "pointer", fontFamily: "inherit", position: "relative", zIndex: 1 },
    bizName: { fontSize: 16, fontWeight: 800, color: "#fff", position: "relative", zIndex: 1, flex: 1 },
    bizCat: { fontSize: 11, color: "rgba(255,255,255,0.45)", position: "relative", zIndex: 1, marginTop: 2, textTransform: "uppercase", letterSpacing: "0.06em" },
    navBar: { display: "flex", background: C.surface, borderTop: `1px solid ${C.border}`, position: "sticky", bottom: 0, zIndex: 100, boxShadow: "0 -4px 20px rgba(0,0,0,0.06)" },
    navBtn: (active) => ({ flex: 1, padding: "11px 4px 9px", border: "none", background: "transparent", color: active ? C.primary : C.muted, fontSize: 10, fontFamily: "inherit", fontWeight: active ? 700 : 500, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, letterSpacing: "0.04em", textTransform: "uppercase", transition: "color 0.15s", position: "relative" }),
    navDot: (active) => ({ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: 24, height: 3, borderRadius: 3, background: active ? C.primary : "transparent", transition: "background 0.2s" }),
    navIcon: { fontSize: 19 },
    content: { flex: 1, paddingBottom: 72, overflowY: "auto" },

    // Dashboard
    statsGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, padding: "16px" },
    statCard: (color, bg) => ({ background: bg, border: `1px solid ${color}33`, borderRadius: 14, padding: "14px", }),
    statNum: (color) => ({ fontSize: 28, fontWeight: 900, color, lineHeight: 1 }),
    statLabel: { fontSize: 11, fontWeight: 600, color: C.muted, marginTop: 4, textTransform: "uppercase", letterSpacing: "0.06em" },
    sectionTitle: { fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase", padding: "4px 16px 10px" },

    // Jobs
    jobCard: { background: C.surface, margin: "0 16px 10px", borderRadius: 14, padding: "14px 16px", border: `1px solid ${C.border}`, boxShadow: "0 1px 6px rgba(0,0,0,0.05)" },
    jobTitle: { fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 4 },
    jobMeta: { fontSize: 12, color: C.muted, marginBottom: 8 },
    jobFooter: { display: "flex", justifyContent: "space-between", alignItems: "center" },
    statusPill: (st) => ({ fontSize: 11, fontWeight: 700, color: (JOB_STATUS_STYLE[st] || {}).color || C.muted, background: (JOB_STATUS_STYLE[st] || {}).bg || "#f5f5f5", borderRadius: 100, padding: "3px 10px" }),
    amount: { fontSize: 14, fontWeight: 800, color: C.text },

    // Profile
    profileCard: { background: C.surface, margin: "16px", borderRadius: 16, padding: "20px", border: `1px solid ${C.border}` },
    profileAvatar: { width: 64, height: 64, borderRadius: 18, background: "linear-gradient(135deg, #e9d5ff, #c4b5fd)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, marginBottom: 12 },
    profileName: { fontSize: 20, fontWeight: 800, color: C.text },
    profileCat: { fontSize: 13, color: C.muted, marginTop: 2 },
    profileField: { marginTop: 16, paddingTop: 16, borderTop: `1px solid ${C.border}` },
    profileFieldLabel: { fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 },
    profileFieldValue: { fontSize: 14, color: C.text },
  };

  return (
    <div style={v.wrap}>
      <div style={v.header}>
        <div style={v.headerGlow} />
        <button style={v.backBtn} onClick={onBack}>←</button>
        <div style={{ position: "relative", zIndex: 1, flex: 1 }}>
          <div style={v.bizName}>🛠️ {vendor.businessName}</div>
          <div style={v.bizCat}>{vendor.category} · Vendor Portal</div>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, color: badge.color, background: "rgba(0,0,0,0.4)", border: `1px solid ${badge.border}`, borderRadius: 100, padding: "4px 10px", position: "relative", zIndex: 1 }}>{badge.icon} {badge.label}</span>
      </div>

      <div style={v.content}>

        {/* ── DASHBOARD ── */}
        {tab === "dashboard" && (
          <>
            <div style={{ padding: "16px 16px 0", fontSize: 18, fontWeight: 800, color: C.text }}>Good morning 👋</div>
            <div style={{ padding: "2px 16px 14px", fontSize: 13, color: C.muted }}>Here's what's happening with your business.</div>

            {/* Vendor Membership Tier Card */}
            {(() => {
              const vt = VENDOR_TIERS[vendorTier] || VENDOR_TIERS.starter;
              return (
                <div style={{ margin: "0 16px 16px", background: vt.bg, border: `2px solid ${vt.border}`, borderRadius: 14, padding: "14px 16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 22 }}>{vt.icon}</span>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: vt.color }}>{vt.label} Plan</div>
                        <div style={{ fontSize: 11, color: "#78716c" }}>{vt.price}</div>
                      </div>
                    </div>
                    {vendorTier !== "elite" && (
                      <button onClick={onUpgradeVendor} style={{ background: vt.color, color: "#fff", border: "none", borderRadius: 10, padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Upgrade Plan</button>
                    )}
                    {vendorTier === "elite" && (
                      <span style={{ background: vt.color, color: "#fff", borderRadius: 100, padding: "3px 10px", fontSize: 11, fontWeight: 700 }}>Max Tier</span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: "#78716c", lineHeight: 1.6 }}>
                    {vt.perks.filter(p => !p.startsWith("~")).slice(0, 3).map(p => <div key={p}>✓ {p}</div>)}
                  </div>
                </div>
              );
            })()}

            <div style={v.statsGrid}>
              <div style={v.statCard(C.primary, C.greenBg)}>
                <div style={v.statNum(C.primary)}>{statusCounts.Active}</div>
                <div style={v.statLabel}>Active Jobs</div>
              </div>
              <div style={v.statCard("#d97706", "#fef3c7")}>
                <div style={v.statNum("#d97706")}>{statusCounts.Pending}</div>
                <div style={v.statLabel}>Pending</div>
              </div>
<div style={v.statCard("#166534", "#dcfce7") }>
                <div style={v.statNum("#166534")}>{statusCounts.Completed}</div>
                <div style={v.statLabel}>Completed</div>
              </div>
              <div style={v.statCard("#b45309", "#fef3c7") }>
                <div style={v.statNum("#b45309")}>{vendorRequests.length}</div>
                <div style={v.statLabel}>Industry Requests</div>
              </div>
            </div>

            <div style={v.sectionTitle}>Recent Jobs</div>
            {VENDOR_MY_JOBS.slice(0, 3).map(job => (
              <div key={job.id} style={v.jobCard}>
                <div style={v.jobTitle}>{job.title}</div>
                <div style={v.jobMeta}>👤 {job.customer} · 📍 {job.city} · 📅 {job.date}</div>
                <div style={v.jobFooter}>
                  <span style={v.statusPill(job.status)}>{job.status}</span>
                  <span style={v.amount}>{job.amount}</span>
                </div>
              </div>
            ))}
            <div style={{ padding: "8px 16px" }}>
              <button onClick={() => setTab("jobs")} style={{ width: "100%", padding: "12px", background: "none", border: `1.5px solid ${C.border}`, borderRadius: 12, fontSize: 14, color: C.primary, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                View All Jobs →
              </button>
            </div>
          </>
        )}

        {/* ── MY JOBS ── */}
        {tab === "jobs" && (
          <>
            {vendorReviewModal && (
              <LeaveReviewModal
                subject={{ name: vendorReviewModal.job.customer }}
                jobId={vendorReviewModal.job.id}
                type="vtc"
                onSubmit={(review) => { onAddReview(review); setVendorReviewModal(null); }}
                onClose={() => setVendorReviewModal(null)}
              />
            )}
            <div style={{ padding: "16px 16px 8px", fontSize: 18, fontWeight: 800, color: C.text }}>My Jobs</div>
            {["Active", "Pending", "Completed", "Declined"].map(status => {
              const jobs = VENDOR_MY_JOBS.filter(j => j.status === status);
              if (jobs.length === 0) return null;
              return (
                <div key={status}>
                  <div style={v.sectionTitle}>{status} ({jobs.length})</div>
                  {jobs.map(job => {
                    const alreadyReviewed = reviews.some(r => r.jobId === job.id && r.type === "vtc");
                    return (
                      <div key={job.id} style={v.jobCard}>
                        <div style={v.jobTitle}>{job.title}</div>
                        <div style={v.jobMeta}>👤 {job.customer} · 📍 {job.city} · 📅 {job.date}</div>
                        <div style={v.jobFooter}>
                          <span style={v.statusPill(job.status)}>{job.status}</span>
                          <span style={v.amount}>{job.amount}</span>
                        </div>
                        {status === "Completed" && (
                          <div style={{ marginTop: 10 }}>
                            {alreadyReviewed ? (
                              <div style={{ fontSize: 12, color: "#166534", fontWeight: 600 }}>✓ Review submitted</div>
                            ) : (
                              <button
                                onClick={() => setVendorReviewModal({ job })}
                                style={{ padding: "8px 16px", background: C.goldLight, border: `1.5px solid ${C.gold}`, borderRadius: 10, fontSize: 12, fontWeight: 700, color: C.gold, cursor: "pointer", fontFamily: "inherit" }}
                              >
                                ⭐ Review Client
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </>
        )}

        {/* ── JOB BOARD ── */}
        {tab === "board" && (
          <>
            <div style={{ padding: "16px 16px 0", fontSize: 18, fontWeight: 800, color: C.text }}>Job Board</div>
            <div style={{ padding: "2px 16px 4px", fontSize: 13, color: C.muted }}>New job requests in your industry are listed below. Review or decline, then send pricing on accepted work.</div>
            <JobBoardFeed
              isVendor={true}
              jobs={allJobPostings.filter(job => job.category === vendor.category)}
              onPostJob={onPostJob}
              bids={bids}
              onBid={onBid}
              onAcceptBid={onAcceptBid}
              onDeclineBid={onDeclineBid}
              onDeclineJob={onDeclineJob}
              declinedJobs={declinedJobs}
              vendorInfo={vendor}
              onMessage={onMessage}
              defaultCategory={vendor.category}
              userTier={userTier}
              onUpgrade={onUpgrade}
            />
          </>
        )}

        {/* ── PROFILE ── */}
        {tab === "profile" && (
          <div style={{ paddingBottom: 80 }}>
          <div style={{ padding: "16px" }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: C.text, marginBottom: 16 }}>My Profile</div>
            <div style={v.profileCard}>
              <div style={{ position: "relative", display: "inline-block", marginBottom: 12 }}>
                <div
                  onClick={() => document.getElementById("vendor-photo-input").click()}
                  style={{ ...v.profileAvatar, marginBottom: 0, overflow: "hidden", cursor: "pointer", position: "relative" }}
                >
                  {vendorPhoto
                    ? <img src={vendorPhoto} alt="Profile" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : "🛠️"}
                  <div style={{ position: "absolute", bottom: 0, right: 0, background: "#6d28d9", borderRadius: "0 0 8px 0", padding: "2px 5px", fontSize: 11, lineHeight: 1 }}>📷</div>
                </div>
                <input
                  id="vendor-photo-input"
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={e => {
                    const file = e.target.files[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = ev => setVendorPhoto(ev.target.result);
                    reader.readAsDataURL(file);
                    e.target.value = "";
                  }}
                />
              </div>
              <div style={v.profileName}>{vendor.businessName}</div>
              <div style={v.profileCat}>{vendor.category}</div>
              <div style={v.profileField}>
                <div style={v.profileFieldLabel}>Email</div>
                <SecureText style={v.profileFieldValue}>{vendor.email}</SecureText>
              </div>
              <div style={v.profileField}>
                <div style={v.profileFieldLabel}>Listing Status</div>
                <div style={{ ...v.profileFieldValue, color: "#6d28d9", fontWeight: 700 }}>✦ Active — Verified Member</div>
              </div>
              <div style={v.profileField}>
                <div style={v.profileFieldLabel}>Privacy</div>
                <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.6 }}>🔒 Your contact info is only visible to Verified+ members. All messages are routed through Cherylé.</div>
              </div>
            </div>
            <button onClick={onBack} style={{ marginTop: 16, width: "100%", padding: "14px", background: "#fff", border: "1.5px solid #fecaca", borderRadius: 13, fontSize: 14, fontWeight: 700, color: "#b91c1c", cursor: "pointer", fontFamily: "inherit" }}>Sign Out</button>
          </div>

          {/* ── VERIFICATION BADGE STATUS ── */}
          <div style={{ margin: "0 16px 0", background: badge.bg, border: `2px solid ${badge.border}`, borderRadius: 16, overflow: "hidden" }}>
            <div style={{ padding: "14px 16px 12px", borderBottom: `1px solid ${badge.border}`, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 26 }}>{badge.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: badge.color }}>{badge.label}</div>
                <div style={{ fontSize: 11, color: badge.color, opacity: 0.8, marginTop: 2, lineHeight: 1.4 }}>{badge.desc}</div>
              </div>
            </div>
            <div style={{ padding: "10px 16px 12px", display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[
                { key: "platform_verified", icon: "✅", label: "Platform Verified" },
                { key: "community_vouched", icon: "🤝", label: "Community Vouched" },
                { key: "super_verified",    icon: "🌟", label: "Super Verified" },
              ].map(t => {
                const earned = vendorBadge === t.key || vendorBadge === "super_verified" ||
                  (t.key === "platform_verified" && vendorBadge === "super_verified") ||
                  (t.key === "community_vouched" && vendorBadge === "super_verified");
                const active = vendorBadge === t.key ||
                  (vendorBadge === "super_verified" && (t.key === "platform_verified" || t.key === "community_vouched" || t.key === "super_verified"));
                return (
                  <div key={t.key} style={{ display: "flex", alignItems: "center", gap: 5, background: active ? badge.border : "#f0ede8", borderRadius: 20, padding: "4px 10px" }}>
                    <span style={{ fontSize: 13 }}>{t.icon}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: active ? badge.color : "#a8a29e" }}>{t.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── DOCUMENTS & CREDENTIALS ── */}
          <div style={{ margin: "12px 16px 0" }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: C.text, marginBottom: 4 }}>Documents & Credentials</div>
            <div style={{ fontSize: 12, color: C.muted, marginBottom: 12, lineHeight: 1.5 }}>Your listing will not be approved until all required documents are submitted and reviewed. Documents are kept private — customers only see your verification badge.</div>

            {/* State selector (if not pre-filled) */}
            {!vendor.state && (
              <div style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px", marginBottom: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>Your Operating State</div>
                <select
                  value={docState}
                  onChange={e => setDocState(e.target.value)}
                  style={{ width: "100%", border: `1.5px solid ${C.border}`, borderRadius: 8, padding: "9px 10px", fontSize: 13, color: C.text, fontFamily: "inherit", background: "#fafaf8" }}
                >
                  <option value="">— Select your state —</option>
                  {["AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}

            {docState && (
              <>
                {/* ── TRACK A: CREDENTIALS ── */}
                <div style={{ background: "#fff", border: `1.5px solid ${C.border}`, borderRadius: 14, overflow: "hidden", marginBottom: 10 }}>
                  <div style={{ background: "#f0fdf4", padding: "12px 14px", borderBottom: "1px solid #d1fae5", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 18 }}>✅</span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#166534" }}>Track A — Professional Credentials</div>
                      <div style={{ fontSize: 11, color: "#166534", opacity: 0.8 }}>Unlocks: Platform Verified ✅ badge</div>
                    </div>
                  </div>
                  {requiredDocs.map((doc, i) => {
                    const uploaded = vendorDocs[doc.id];
                    const statusColors = { pending: { bg: "#fffbeb", color: "#d97706", label: "⏳ Under Review" }, approved: { bg: "#f0fdf4", color: "#166534", label: "✅ Approved" }, rejected: { bg: "#fef2f2", color: "#b91c1c", label: "❌ Rejected" } };
                    const sc = uploaded ? (statusColors[uploaded.status] || statusColors.pending) : null;
                    return (
                      <div key={doc.id} style={{ padding: "13px 14px", borderBottom: i < requiredDocs.length - 1 ? `1px solid ${C.border}` : "none" }}>
                        <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{doc.label}</div>
                            <div style={{ fontSize: 11, color: C.muted, marginTop: 2, lineHeight: 1.4 }}>{doc.note}</div>
                            {uploaded && (
                              <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 6, background: sc.bg, borderRadius: 8, padding: "5px 9px", alignSelf: "flex-start", width: "fit-content" }}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: sc.color }}>{sc.label}</span>
                                <span style={{ fontSize: 10, color: sc.color, opacity: 0.8 }}>· {uploaded.fileName}</span>
                              </div>
                            )}
                          </div>
                          <div>
                            <label style={{ display: "flex", alignItems: "center", gap: 5, background: uploaded ? "#f0fdf4" : C.primary, color: uploaded ? "#166534" : "#fff", border: uploaded ? "1.5px solid #86efac" : "none", borderRadius: 9, padding: "7px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
                              {uploaded ? "↑ Replace" : "↑ Upload"}
                              <input type="file" accept="image/*,.pdf,.doc,.docx" style={{ display: "none" }} onChange={e => { if (e.target.files[0]) { uploadDoc(doc.id, e.target.files[0]); e.target.value = ""; } }} />
                            </label>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* ── TRACK B: CHURCH VOUCHER ── */}
                <div style={{ background: "#fff", border: `1.5px solid ${C.border}`, borderRadius: 14, overflow: "hidden", marginBottom: 10 }}>
                  <div style={{ background: "#dbeafe", padding: "12px 14px", borderBottom: "1px solid #bfdbfe", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 18 }}>🤝</span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#1e40af" }}>Track B — Church Voucher</div>
                      <div style={{ fontSize: 11, color: "#1e40af", opacity: 0.8 }}>For members without full credentials · Unlocks: Community Vouched 🤝 badge</div>
                    </div>
                  </div>
                  <div style={{ padding: "10px 14px 6px", background: "#eff6ff", borderBottom: `1px solid ${C.border}` }}>
                    <div style={{ fontSize: 11, color: "#1e40af", lineHeight: 1.5 }}>Don't have a trade license yet? Your pastor can vouch for your character and skill. You'll operate under <b>Community Vouched</b> status with limited job types until full credentials are earned.</div>
                  </div>
                  {CHURCH_VOUCHER_DOCS.map((doc, i) => {
                    const uploaded = vendorDocs[doc.id];
                    const statusColors = { pending: { bg: "#fffbeb", color: "#d97706", label: "⏳ Under Review" }, approved: { bg: "#f0fdf4", color: "#166534", label: "✅ Approved" }, rejected: { bg: "#fef2f2", color: "#b91c1c", label: "❌ Rejected" } };
                    const sc = uploaded ? (statusColors[uploaded.status] || statusColors.pending) : null;
                    return (
                      <div key={doc.id} style={{ padding: "13px 14px", borderBottom: i < CHURCH_VOUCHER_DOCS.length - 1 ? `1px solid ${C.border}` : "none" }}>
                        <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{doc.label}</div>
                            <div style={{ fontSize: 11, color: C.muted, marginTop: 2, lineHeight: 1.4 }}>{doc.note}</div>
                            {uploaded && (
                              <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 6, background: sc.bg, borderRadius: 8, padding: "5px 9px", width: "fit-content" }}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: sc.color }}>{sc.label}</span>
                                <span style={{ fontSize: 10, color: sc.color, opacity: 0.8 }}>· {uploaded.fileName}</span>
                              </div>
                            )}
                          </div>
                          <label style={{ display: "flex", alignItems: "center", gap: 5, background: uploaded ? "#dbeafe" : "#1e40af", color: uploaded ? "#1e40af" : "#fff", border: uploaded ? "1.5px solid #93c5fd" : "none", borderRadius: 9, padding: "7px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
                            {uploaded ? "↑ Replace" : "↑ Upload"}
                            <input type="file" accept="image/*,.pdf,.doc,.docx" style={{ display: "none" }} onChange={e => { if (e.target.files[0]) { uploadDoc(doc.id, e.target.files[0]); e.target.value = ""; } }} />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* ── SUPER VERIFIED CALLOUT ── */}
                <div style={{ background: "linear-gradient(135deg, #fef3c7, #fffbeb)", border: "1.5px solid #fcd34d", borderRadius: 14, padding: "14px 16px", marginBottom: 12, display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <span style={{ fontSize: 24, flexShrink: 0 }}>🌟</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "#92400e", marginBottom: 3 }}>Super Verified — Complete Both Tracks</div>
                    <div style={{ fontSize: 11, color: "#92400e", lineHeight: 1.5 }}>Submit both your professional credentials (Track A) <b>and</b> your Church Voucher (Track B) to earn the highest trust badge on the platform. Super Verified vendors get priority placement and maximum customer confidence.</div>
                  </div>
                </div>
              </>
            )}
          </div>
          </div>
        )}

        {/* ── SCORE DASHBOARD ── */}
        {tab === "score" && (() => {
          const demoV = vendors.find(vv => vv.category === vendor.category) || vendors[0];
          // Score is based only on reviews earned in the current 30-day period
          const score  = computeScore(demoV, periodReviews);
          const tier   = getScoreTier(score);
          const tierIdx   = SCORE_TIERS.findIndex(t => t === tier);
          const nextTier  = tierIdx > 0 ? SCORE_TIERS[tierIdx - 1] : null;
          const ptsToNext = nextTier ? nextTier.min - score : 0;

          const factors = [
            { label: "Star Rating",     icon: "⭐", value: `${demoV.rating} / 5.0`, pts: Math.round((demoV.rating / 5) * 50),                                             max: 50, color: "#d97706", tip: demoV.rating < 5 ? "Every 5-star review raises this factor" : "Perfect rating — keep it up!" },
            { label: "Review Count",    icon: "📝", value: `${demoV.reviews} reviews`, pts: Math.round(Math.min(Math.log10(demoV.reviews + 1) / Math.log10(110) * 25, 25)), max: 25, color: C.primary,  tip: `${Math.max(0, 110 - demoV.reviews)} more reviews to max this factor` },
            { label: "Church Verified", icon: "✝️", value: demoV.verified ? "Verified ✓" : "Unverified", pts: demoV.verified ? 15 : 0,                                    max: 15, color: "#166534", tip: demoV.verified ? "Full points earned — stay verified" : "Get pastor-verified to earn +15 pts" },
            { label: "Church Tenure",   icon: "⛪", value: `${demoV.years} yrs`,       pts: Math.min(demoV.years * 2, 10),                                                   max: 10, color: "#1e40af", tip: demoV.years >= 5 ? "Max tenure points earned" : `${5 - demoV.years} more years to max this factor` },
          ];

          const scoreHistory = [
            { period: "Feb", score: Math.max(0, score - 11) },
            { period: "Mar", score: Math.max(0, score - 7)  },
            { period: "Apr", score: Math.max(0, score - 4)  },
            { period: "May", score: Math.max(0, score - 2)  },
            { period: "Now", score },
          ];
          const maxH = Math.max(...scoreHistory.map(h => h.score));
          const minH = Math.min(...scoreHistory.map(h => h.score));

          const R = 70, CX = 90, CY = 92;
          const circ  = Math.PI * R;
          const offset = circ * (1 - score / 100);
          const tierColor = tier ? tier.color : C.primary;

          const catVendors = [...vendors.filter(vv => vv.category === demoV.category)]
            .sort((a, b) => computeScore(b, reviews) - computeScore(a, reviews));
          const rank = catVendors.findIndex(vv => vv.id === demoV.id) + 1;
          const demoReviews = SAMPLE_REVIEWS.filter(r => r.vendorId === demoV.id);

          return (
            <div style={{ paddingBottom: 80 }}>

              {/* Gauge header */}
              <div style={{ background: "linear-gradient(160deg, #1e0a38, #3b0764)", padding: "20px 20px 28px", textAlign: "center" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.45)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 16 }}>Cherylé Trust Score</div>

                {/* SVG Arc Gauge */}
                <div style={{ position: "relative", display: "inline-block" }}>
                  <svg width="180" height="100" viewBox="0 0 180 100">
                    <path d={`M ${CX-R} ${CY} A ${R} ${R} 0 0 0 ${CX+R} ${CY}`} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="14" strokeLinecap="round" />
                    <path d={`M ${CX-R} ${CY} A ${R} ${R} 0 0 0 ${CX+R} ${CY}`} fill="none" stroke={tierColor} strokeWidth="14" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset} />
                    {/* Tick marks */}
                    {[0, 25, 50, 75, 100].map((pct, i) => {
                      const angle = Math.PI * (1 - pct / 100);
                      const x1 = CX + (R - 20) * Math.cos(angle);
                      const y1 = CY - (R - 20) * Math.sin(angle);
                      const x2 = CX + (R - 26) * Math.cos(angle);
                      const y2 = CY - (R - 26) * Math.sin(angle);
                      return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,0.25)" strokeWidth="2" strokeLinecap="round" />;
                    })}
                  </svg>
                  <div style={{ position: "absolute", bottom: 4, left: 0, right: 0, textAlign: "center" }}>
                    <div style={{ fontSize: 38, fontWeight: 900, color: "#fff", lineHeight: 1 }}>{score}</div>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", marginTop: 2, letterSpacing: "0.05em" }}>OUT OF 100</div>
                  </div>
                </div>

                {/* Tier badge */}
                {tier ? (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.1)", border: `1px solid ${tierColor}55`, borderRadius: 100, padding: "6px 18px", marginTop: 14 }}>
                    <span style={{ fontSize: 16 }}>{tier.icon}</span>
                    <span style={{ fontSize: 13, fontWeight: 800, color: tierColor }}>{tier.label} Vendor</span>
                  </div>
                ) : (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.08)", borderRadius: 100, padding: "6px 18px", marginTop: 14 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.5)" }}>Keep earning reviews to rank up</span>
                  </div>
                )}

                {nextTier && (
                  <div style={{ marginTop: 10, fontSize: 12, color: "rgba(255,255,255,0.45)" }}>
                    <span style={{ color: "#fbbf24", fontWeight: 700 }}>{ptsToNext} pts</span> away from {nextTier.icon} {nextTier.label}
                  </div>
                )}
                {!nextTier && tier && (
                  <div style={{ marginTop: 10, fontSize: 12, color: "rgba(255,255,255,0.45)" }}>🏆 Highest tier reached!</div>
                )}
              </div>

              {/* Quarter period banner */}
              <div style={{ margin: "14px 16px 0", borderRadius: 14, padding: "14px 16px", background: periodUrgent ? "#fef3c7" : C.greenBg, border: `1.5px solid ${periodUrgent ? "#fcd34d" : C.border}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <span style={{ fontSize: 22 }}>{periodUrgent ? "⏳" : "📅"}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: periodUrgent ? "#92400e" : C.text }}>
                      {quarter.label} — {periodUrgent ? "Ending soon!" : "In Progress"}
                    </div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 1 }}>
                      Score & rewards reset on <b>{quarter.deadlineStr}</b> · {periodDaysLeft} day{periodDaysLeft !== 1 ? "s" : ""} left
                    </div>
                  </div>
                </div>
                {/* Quarter progress bar */}
                <div style={{ height: 6, background: "rgba(0,0,0,0.08)", borderRadius: 100, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.min(100, ((quarter.daysTotal - periodDaysLeft) / quarter.daysTotal) * 100)}%`, background: periodUrgent ? "#d97706" : C.primary, borderRadius: 100 }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                  <span style={{ fontSize: 10, color: C.muted }}>Quarter start</span>
                  <span style={{ fontSize: 10, color: C.muted, fontWeight: 700 }}>{quarter.deadlineStr} deadline</span>
                </div>
              </div>

              {/* Rank card */}
              <div style={{ margin: "10px 16px 0", background: C.surface, borderRadius: 14, padding: "14px 16px", border: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: rank === 1 ? "#fef3c7" : rank === 2 ? "#f1f5f9" : C.greenBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>
                  {rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : "📊"}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 800, color: C.text }}>#{rank} in {demoV.category}</div>
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>Out of {catVendors.length} {demoV.category} vendors on Cherylé</div>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: rank === 1 ? "#d97706" : C.primary }}>
                  {rank === 1 ? "👑 Top!" : `Top ${Math.round((rank / catVendors.length) * 100)}%`}
                </div>
              </div>

              {/* Score breakdown */}
              <div style={{ padding: "16px 16px 4px", fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase" }}>Score Breakdown</div>
              <div style={{ padding: "0 16px", display: "grid", gap: 10 }}>
                {factors.map(f => (
                  <div key={f.label} style={{ background: C.surface, borderRadius: 14, padding: "14px 16px", border: `1px solid ${C.border}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 20 }}>{f.icon}</span>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{f.label}</div>
                          <div style={{ fontSize: 12, color: C.muted }}>{f.value}</div>
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 18, fontWeight: 900, color: f.color }}>{f.pts}</div>
                        <div style={{ fontSize: 10, color: C.muted }}>/ {f.max} pts</div>
                      </div>
                    </div>
                    <div style={{ height: 6, background: C.border, borderRadius: 100, overflow: "hidden", marginBottom: 6 }}>
                      <div style={{ height: "100%", width: `${(f.pts / f.max) * 100}%`, background: f.color, borderRadius: 100 }} />
                    </div>
                    <div style={{ fontSize: 11, color: C.muted }}>{f.tip}</div>
                  </div>
                ))}
              </div>

              {/* ── REWARDS SECTION ── */}

              {/* Claim success toast */}
              {claimSuccess && (
                <div style={{ margin: "14px 16px 0", background: "#dcfce7", border: "1.5px solid #86efac", borderRadius: 14, padding: "14px 16px", display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 22 }}>🎉</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "#166534" }}>Reward Claimed!</div>
                    <div style={{ fontSize: 12, color: "#15803d" }}>{claimSuccess} — we'll reach out within 2 business days.</div>
                  </div>
                </div>
              )}

              <div style={{ padding: "16px 16px 4px", fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase" }}>Rewards Program</div>
              <div style={{ padding: "2px 16px 10px", fontSize: 12, color: C.muted }}>Earn rewards automatically as your Trust Score grows. Higher tiers unlock bigger perks.</div>

              {/* All tier reward cards */}
              {TIER_REWARDS.map((tierData, tIdx) => {
                const isUnlocked = score >= tierData.minScore;
                const isCurrent  = tier && tier.label === tierData.tier;
                return (
                  <div key={tierData.tier} style={{ margin: "0 16px 12px", borderRadius: 16, border: `2px solid ${isCurrent ? tierData.color : isUnlocked ? tierData.border : C.border}`, overflow: "hidden", opacity: isUnlocked ? 1 : 0.55 }}>

                    {/* Tier header */}
                    <div style={{ background: isUnlocked ? tierData.bg : "#f5f5f4", padding: "12px 16px", display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 22 }}>{tierData.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 800, color: isUnlocked ? tierData.color : C.muted }}>{tierData.tier}</div>
                        <div style={{ fontSize: 11, color: isUnlocked ? tierData.color + "99" : C.muted, marginTop: 1 }}>
                          {tierData.minScore === 0 ? "Starting tier" : `Unlocks at ${tierData.minScore}+ score`}
                        </div>
                      </div>
                      {isCurrent && (
                        <span style={{ fontSize: 10, fontWeight: 800, color: tierData.color, background: "#fff", border: `1px solid ${tierData.border}`, borderRadius: 100, padding: "3px 10px" }}>YOUR TIER</span>
                      )}
                      {!isUnlocked && (
                        <span style={{ fontSize: 11, fontWeight: 700, color: C.muted }}>🔒 {tierData.minScore - score} pts away</span>
                      )}
                    </div>

                    {/* Perks list */}
                    <div style={{ background: C.surface }}>
                      {tierData.perks.map((perk, pIdx) => {
                        return (
                          <div key={perk.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderTop: pIdx === 0 ? `1px solid ${C.border}` : `1px solid ${C.border}` }}>
                            <div style={{ width: 36, height: 36, borderRadius: 10, background: isUnlocked ? tierData.bg : "#f5f5f4", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
                              {perk.icon}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 700, color: isUnlocked ? C.text : C.muted }}>{perk.label}</div>
                              <div style={{ fontSize: 11, color: C.muted, marginTop: 2, lineHeight: 1.4 }}>{perk.desc}</div>
                              {rewardStatus(perk.id).claimed && (
                                <div style={{ fontSize: 10, fontWeight: 700, color: "#166534", marginTop: 3 }}>✓ Claimed this quarter</div>
                              )}
                            </div>
                            {perk.claimable && isUnlocked && (() => {
                              const { claimed: isClaimed } = rewardStatus(perk.id);
                              return isClaimed ? (
                                <div style={{ textAlign: "center", flexShrink: 0 }}>
                                  <div style={{ fontSize: 11, fontWeight: 700, color: "#166534", background: "#dcfce7", borderRadius: 8, padding: "4px 10px" }}>✓ Claimed</div>
                                  <div style={{ fontSize: 10, color: C.muted, marginTop: 3 }}>Resets {quarter.deadlineStr}</div>
                                </div>
                              ) : (
                                <button
                                  onClick={() => claimReward(perk.id, perk.reward)}
                                  style={{ fontSize: 11, fontWeight: 800, color: "#fff", background: tierData.color, border: "none", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontFamily: "inherit", flexShrink: 0, whiteSpace: "nowrap" }}
                                >
                                  Claim →
                                </button>
                              );
                            })()}
                            {!isUnlocked && (
                              <span style={{ fontSize: 16, color: "#d1d5db", flexShrink: 0 }}>🔒</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Quarter goal card */}
              <div style={{ margin: "0 16px 14px", background: "#faf5ff", border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "14px 16px" }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: C.text, marginBottom: 10 }}>
                  🎯 {quarter.label} Goals
                </div>

                {nextTier ? (
                  <>
                    <div style={{ fontSize: 12, color: C.muted, marginBottom: 8, lineHeight: 1.5 }}>
                      You need <b style={{ color: C.primary }}>{ptsToNext} more pts</b> to reach {nextTier.icon} <b>{nextTier.label}</b> before <b>{quarter.deadlineStr}</b>.
                      {periodDaysLeft <= 30 && ` Only ${periodDaysLeft} days left — act now.`}
                    </div>
                    <div style={{ height: 8, background: C.border, borderRadius: 100, overflow: "hidden", marginBottom: 10 }}>
                      <div style={{ height: "100%", width: `${Math.min(100, ((score - (tier?.min ?? 0)) / (nextTier.min - (tier?.min ?? 0))) * 100)}%`, background: `linear-gradient(90deg, ${C.primary}, #d97706)`, borderRadius: 100 }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.muted, marginBottom: 10 }}>
                      <span>{tier?.icon} {tier?.label ?? "Standard"}</span>
                      <span>{nextTier.icon} {nextTier.label} at {nextTier.min} pts</span>
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: 12, color: "#166534", fontWeight: 600, marginBottom: 10 }}>
                    🏆 You've reached Elite this quarter — maintain it through {quarter.deadlineStr}!
                  </div>
                )}

                {[
                  nextTier && `Earn ${ptsToNext} pts by ${quarter.deadlineStr} to unlock ${nextTier.icon} ${nextTier.label} rewards`,
                  demoV.rating < 5 && `Every 5-star review this quarter raises your rating factor`,
                  !demoV.verified && `Get church-verified before ${quarter.deadlineStr} for an instant +15 pts`,
                  `Complete more jobs in ${quarter.label} to grow your review count`,
                  periodUrgent && `Only ${periodDaysLeft} days left — claim your earned rewards now before they reset!`,
                ].filter(Boolean).map((tip, i) => (
                  <div key={i} style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                    <span style={{ color: C.primary, flexShrink: 0, marginTop: 1 }}>✦</span>
                    <span style={{ fontSize: 12, color: C.text, lineHeight: 1.5 }}>{tip}</span>
                  </div>
                ))}
              </div>

              {/* Score trend chart */}
              <div style={{ margin: "14px 16px 0", background: C.surface, borderRadius: 14, padding: "14px 16px", border: `1px solid ${C.border}` }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 14 }}>📈 Score Trend</div>
                <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 70 }}>
                  {scoreHistory.map((h, i) => {
                    const barH = maxH > minH ? ((h.score - minH) / (maxH - minH)) * 46 + 16 : 46;
                    const isNow = i === scoreHistory.length - 1;
                    return (
                      <div key={h.period} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                        <div style={{ fontSize: 10, fontWeight: 700, color: isNow ? C.primary : C.muted }}>{h.score}</div>
                        <div style={{ width: "100%", height: barH, background: isNow ? C.primary : C.border, borderRadius: "6px 6px 4px 4px" }} />
                        <div style={{ fontSize: 10, color: isNow ? C.primary : C.muted, fontWeight: isNow ? 700 : 500 }}>{h.period}</div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 10, textAlign: "center" }}>
                  ↑ Up {score - scoreHistory[0].score} pts over the last 4 months
                </div>
              </div>

              {/* Recent reviews */}
              <div style={{ padding: "16px 16px 4px", fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase" }}>Recent Reviews</div>
              <div style={{ padding: "0 16px" }}>
                {demoReviews.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "24px", color: C.muted, fontSize: 13 }}>No reviews yet — complete jobs to earn your first review.</div>
                ) : demoReviews.slice(0, 3).map(r => (
                  <div key={r.id} style={{ background: C.surface, borderRadius: 12, padding: "14px", border: `1px solid ${C.border}`, marginBottom: 10, marginTop: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{r.author}</span>
                      <span style={{ fontSize: 13, color: "#d97706" }}>{"★".repeat(r.rating)}</span>
                    </div>
                    <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.6, margin: "0 0 4px" }}>{r.text}</p>
                    <div style={{ fontSize: 11, color: "#a8a29e" }}>{r.date}</div>
                  </div>
                ))}
              </div>

            </div>
          );
        })()}

        {/* ── NOTIFICATIONS ── */}
        {tab === "notif" && (
          <div style={{ padding: "16px 16px 0" }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: C.text, marginBottom: 4 }}>Notifications</div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 16 }}>Updates on your jobs, quotes, and messages.</div>
            {VENDOR_NOTIFICATIONS.map(n => {
              const tc = { job: { bg: "#ede9fe", color: "#6d28d9" }, accepted: { bg: "#dcfce7", color: "#166534" }, message: { bg: "#dbeafe", color: "#1e40af" }, system: { bg: "#fef3c7", color: "#92400e" } }[n.type] || { bg: "#f5f5f4", color: "#78716c" };
              return (
                <div key={n.id} style={{ display: "flex", gap: 12, padding: "14px", background: n.read ? C.surface : "#faf9ff", borderRadius: 14, border: `1px solid ${n.read ? C.border : "#ddd6fe"}`, marginBottom: 10 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: tc.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{n.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{n.title}</div>
                      {!n.read && <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.primary, flexShrink: 0, marginTop: 4 }} />}
                    </div>
                    <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.5 }}>{n.body}</div>
                    <div style={{ fontSize: 11, color: "#a8a29e", marginTop: 4 }}>{n.time}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Back-office nav */}
      <div style={v.navBar}>
        {[
          { id: "dashboard", icon: "📊", label: "Dashboard" },
          { id: "jobs",      icon: "📋", label: "My Jobs" },
          { id: "board",     icon: "📌", label: "Board" },
          { id: "score",     icon: "⭐", label: "My Score" },
          { id: "profile",   icon: "👤", label: "Profile" },
        ].map(t => (
          <button key={t.id} style={v.navBtn(tab === t.id)} onClick={() => setTab(t.id)}>
            <div style={v.navDot(tab === t.id)} />
            <span style={v.navIcon}>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const DENOMINATIONS = [
  "Baptist", "Catholic", "Church of God in Christ (COGIC)",
  "Episcopal", "Lutheran", "Methodist", "Non-Denominational",
  "Pentecostal", "Presbyterian", "Seventh-day Adventist", "Other",
];

const REFERRAL_SOURCES = [
  "A Friend or Family Member", "My Church", "Social Media",
  "Google Search", "Flyer / Event", "Other",
];

// ══════════════════════════════════════════════════════════
//  TIER SYSTEM
// ══════════════════════════════════════════════════════════
const TIERS = {
  guest: {
    label: "Demo Access", price: "No account needed", icon: "👤",
    color: "#78716c", bg: "#f5f5f4", border: "#e7e5e4",
    perks: ["Browse provider listings", "View ratings & reviews", "View job board (read-only)", "Faith feed — prayers, testimonies & encouragement"],
    blocked: ["Map view", "Church verification details", "In-app messaging", "Post jobs", "Send quotes / bids", "Leave reviews", "In-app calls"],
  },
  basic: {
    label: "Basic Member", price: "Free", icon: "⭐",
    color: "#d97706", bg: "#fffbeb", border: "#fde68a",
    perks: [
      "~⭐ Basic — Free",
      "Browse vendor listings",
      "3 map pins visible (rest blurred & locked)",
      "3 vendor searches per day",
      "1 free quote per day · $1.99 each after that",
      "Post 1 job at a time",
      "View vendor ratings (no contact info)",
      "Community Feed — view only",
      "No messaging vendors directly",
      "No in-app calls",
      "No reviews or testimonials",
    ],
    blocked: [
      "Full map — all vendors visible",
      "Direct vendor messaging",
      "In-app calls",
      "Leave reviews",
      "View church verification details",
      "Unlimited searches",
      "Unlimited quotes",
    ],
    limits: { mapPins: 3, freeQuotes: 1, extraQuoteCost: 1.99, searchesPerDay: 3, jobsAtOnce: 1 },
  },
  verified: {
    label: "Verified Church", price: "$4.99 / month", icon: "✦",
    color: "#6d28d9", bg: "#f5f3ff", border: "#ddd6fe",
    perks: [
      "~Everything in Basic",
      "Browse vendor listings",
      "3 map pins visible (rest blurred)",
      "3 searches per day",
      "Community Feed — view only",
      "~✦ Verified Church Member",
      "5 job posts per month",
      "5 quotes per month (no extra charge)",
      "✦ Church-Verified badge on your profile",
      "View vendor church verification details",
      "Up to 8 messages per month",
      "3 in-app calls per month",
      "Up to 5 reviews per month (text, photo & video)",
      "Community Feed — post prayers, testimonies & encouragement",
    ],
    blocked: [
      "Full map — all vendors visible",
      "Unlimited searches",
      "Unlimited messaging & calls",
      "Priority vendor matching",
      "Jobs pinned at top of board",
    ],
    limits: { mapPins: 3, jobsPerMonth: 5, quotesPerMonth: 5, messagesPerMonth: 8, callsPerMonth: 3, reviewsPerMonth: 5, searchesPerDay: 3 },
  },
  premium: {
    label: "Premium", price: "$9.99 / month", icon: "👑",
    color: "#b45309", bg: "#fffbeb", border: "#fcd34d",
    perks: [
      "~Everything in Basic",
      "Browse vendor listings",
      "Community Feed — view only",
      "~Everything in Verified Church",
      "✦ Church-Verified badge",
      "8 messages/month · 3 calls/month",
      "5 reviews/month",
      "Community Feed posting — all types",
      "~👑 Premium — Full Access",
      "Full map — ALL vendors visible",
      "Unlimited searches, quotes & job posts",
      "Unlimited direct messaging & in-app calls",
      "Unlimited reviews — text, photo & video",
      "👑 Priority vendor matching — best vendors first",
      "Jobs featured at top of the board",
      "Exclusive member-only vendor deals",
      "Advanced vendor trust score breakdowns",
      "First access to new platform features",
      "Dedicated priority support line",
    ],
    blocked: [],
    limits: {},
  },
};

const FEATURES = {
  viewMap:        ["basic", "verified", "premium"],
  viewChurchInfo: ["basic", "verified", "premium"],
  viewContactInfo:[],
  sendMessage:    ["basic", "verified", "premium"],
  leaveReview:    ["verified", "premium"],
  directContact:  [],
  inAppCall:      ["verified", "premium"],
  // Job board
  postJob:        ["basic", "verified", "premium"],
  viewJobDetail:  ["guest", "basic", "verified", "premium"],
  searchBoard:    ["basic", "verified", "premium"],
  bidOnJob:       ["basic", "verified", "premium"],
  featuredBoard:  ["premium"],
};

// Max active job posts per tier (customers)
const JOB_POST_LIMITS = { guest: 0, basic: 3, verified: 5, premium: Infinity };
// Max bids per session per tier (vendors)
const BID_SESSION_LIMITS = { guest: 0, basic: 3, verified: 10, premium: Infinity };
// Extra quote cost for Basic after 1 free/day
const EXTRA_QUOTE_COST = 1.99;

function can(tier, feature) {
  return FEATURES[feature]?.includes(tier) ?? false;
}

// ── Block copy / paste on sensitive text ──────────────────
function SecureText({ children, style }) {
  const block = e => e.preventDefault();
  return (
    <span
      style={{ userSelect: "none", WebkitUserSelect: "none", ...style }}
      onCopy={block} onCut={block} onContextMenu={block} onDragStart={block}
    >
      {children}
    </span>
  );
}

// ── Locked feature placeholder ────────────────────────────
function Locked({ label = "Upgrade to view", onUpgrade }) {
  return (
    <span
      onClick={onUpgrade}
      style={{
        display: "inline-flex", alignItems: "center", gap: 5,
        background: "#f5f3ff", border: "1px dashed #c4b5fd",
        color: "#6d28d9", borderRadius: 8,
        padding: "4px 12px", fontSize: 12,
        fontWeight: 600, cursor: "pointer",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      🔒 {label}
    </span>
  );
}

// ── In-App Message Modal ──────────────────────────────────
function InAppMessageModal({ vendor, onClose }) {
  const [msg, setMsg] = useState(vendor.initialMessage || "");
  const [sent, setSent] = useState(false);
  const block = e => e.preventDefault();

  const overlay = {
    position: "fixed", inset: 0, background: "rgba(15,5,30,0.7)",
    zIndex: 300, display: "flex", alignItems: "flex-end",
    justifyContent: "center", padding: "0 0 0 0",
  };
  const sheet = {
    background: "#fff", borderRadius: "22px 22px 0 0",
    padding: "24px 20px 36px", width: "100%", maxWidth: 430,
    boxShadow: "0 -8px 40px rgba(0,0,0,0.2)",
    fontFamily: "system-ui, sans-serif",
  };

  if (sent) return (
    <div style={overlay} onClick={onClose}>
      <div style={sheet} onClick={e => e.stopPropagation()}>
        <div style={{ textAlign: "center", padding: "12px 0 8px" }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>✅</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#1e0a38", marginBottom: 8 }}>Message Sent!</div>
          <div style={{ fontSize: 14, color: "#78716c", lineHeight: 1.6 }}>
            Your message to <b>{vendor.name}</b> has been delivered through Cherylé.<br />
            All replies will appear in your inbox.
          </div>
          <button onClick={onClose} style={{ marginTop: 20, padding: "12px 32px", background: "#6d28d9", color: "#fff", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Done</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={overlay} onClick={onClose}>
      <div style={sheet} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#1e0a38" }}>Message {vendor.name}</div>
            <div style={{ fontSize: 12, color: "#78716c", marginTop: 2 }}>Sent securely through Cherylé</div>
          </div>
          <button onClick={onClose} style={{ background: "#f5f3ff", border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 14, cursor: "pointer", color: "#6d28d9", fontWeight: 700 }}>✕</button>
        </div>
        <textarea
          value={msg}
          onChange={e => setMsg(e.target.value)}
          onCopy={block} onCut={block} onContextMenu={block}
          placeholder="Write your message here..."
          style={{
            width: "100%", boxSizing: "border-box",
            padding: "12px 14px", fontSize: 15,
            border: "1.5px solid #ddd6fe", borderRadius: 12,
            fontFamily: "inherit", resize: "none", minHeight: 110,
            outline: "none", color: "#1e0a38",
          }}
        />
        <div style={{ fontSize: 11, color: "#78716c", marginTop: 6, marginBottom: 14 }}>
          🔒 Private information is protected. No contact details are shared.
        </div>
        <button
          onClick={() => { if (msg.trim()) setSent(true); }}
          disabled={!msg.trim()}
          style={{
            width: "100%", padding: "14px", background: msg.trim() ? "#6d28d9" : "#e9d5ff",
            color: msg.trim() ? "#fff" : "#a78bfa", border: "none",
            borderRadius: 13, fontSize: 15, fontFamily: "inherit",
            fontWeight: 700, cursor: msg.trim() ? "pointer" : "default",
            transition: "all 0.2s",
          }}
        >
          Send Message
        </button>
      </div>
    </div>
  );
}

// ── In-App Call Modal ─────────────────────────────────────
function InAppCallModal({ vendor, onClose }) {
  const [phase, setPhase] = useState("connecting"); // connecting | connected | ended
  const [seconds, setSeconds] = useState(0);

  useState(() => {
    const t = setTimeout(() => setPhase("connected"), 2200);
    return () => clearTimeout(t);
  });

  // tick timer once connected
  useState(() => {
    if (phase !== "connected") return;
    const t = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(t);
  });

  function fmt(s) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  function endCall() { setPhase("ended"); setTimeout(onClose, 1200); }

  const overlay = { position: "fixed", inset: 0, background: "rgba(10,2,20,0.92)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui, sans-serif" };

  return (
    <div style={overlay}>
      <div style={{ textAlign: "center", padding: "0 32px", width: "100%", maxWidth: 380 }}>

        {/* Avatar ring */}
        <div style={{ position: "relative", display: "inline-block", marginBottom: 28 }}>
          <div style={{
            width: 100, height: 100, borderRadius: "50%",
            background: "linear-gradient(135deg, #4c1d95, #7c3aed)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 44, margin: "0 auto",
            boxShadow: phase === "connecting"
              ? "0 0 0 16px rgba(109,40,217,0.15), 0 0 0 32px rgba(109,40,217,0.07)"
              : "0 0 0 16px rgba(22,163,74,0.2), 0 0 0 32px rgba(22,163,74,0.08)",
            transition: "box-shadow 0.6s ease",
          }}>
            {vendor.avatar || "🛠️"}
          </div>
        </div>

        {/* Name — never shows phone */}
        <div style={{ fontSize: 22, fontWeight: 800, color: "#fff", marginBottom: 6 }}>{vendor.name}</div>
        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", marginBottom: 6 }}>{vendor.category}</div>

        {/* Status */}
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8,
          color: phase === "connected" ? "#4ade80" : phase === "ended" ? "#f87171" : "rgba(255,255,255,0.55)" }}>
          {phase === "connecting" && "🔄 Connecting securely..."}
          {phase === "connected" && `🔒 Connected · ${fmt(seconds)}`}
          {phase === "ended" && "Call ended"}
        </div>

        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.25)", marginBottom: 48, letterSpacing: "0.04em" }}>
          Your number is private · Routed through Cherylé
        </div>

        {/* Controls */}
        <div style={{ display: "flex", justifyContent: "center", gap: 28 }}>
          <div style={{ textAlign: "center" }}>
            <button style={{ width: 60, height: 60, borderRadius: "50%", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", color: "#fff", fontSize: 22, cursor: "pointer" }}>🔇</button>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 6 }}>Mute</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <button
              onClick={phase === "connected" ? endCall : onClose}
              style={{ width: 68, height: 68, borderRadius: "50%", background: phase === "ended" ? "#374151" : "#dc2626", border: "none", color: "#fff", fontSize: 26, cursor: "pointer", boxShadow: "0 4px 20px rgba(220,38,38,0.5)" }}
            >📵</button>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 6 }}>End</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <button style={{ width: 60, height: 60, borderRadius: "50%", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", color: "#fff", fontSize: 22, cursor: "pointer" }}>🔊</button>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 6 }}>Speaker</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Tier Upgrade Modal ────────────────────────────────────
function VendorTierUpgradeModal({ currentTier, onSelect, onClose }) {
  const tierKeys = ["starter", "professional", "elite"];
  const currentIdx = tierKeys.indexOf(currentTier);
  const overlay = { position: "fixed", inset: 0, background: "rgba(15,5,30,0.8)", zIndex: 500, display: "flex", alignItems: "flex-end", justifyContent: "center" };
  const sheet   = { background: "#fff", borderRadius: "22px 22px 0 0", width: "100%", maxWidth: 430, maxHeight: "90vh", overflowY: "auto", fontFamily: "system-ui, sans-serif" };
  return (
    <div style={overlay} onClick={onClose}>
      <div style={sheet} onClick={e => e.stopPropagation()}>
        <div style={{ background: "#1e0a38", padding: "20px 20px 16px", borderRadius: "22px 22px 0 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#fff" }}>Vendor Membership Plans</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginTop: 4 }}>
              Current: <b style={{ color: "#fff" }}>{VENDOR_TIERS[currentTier].icon} {VENDOR_TIERS[currentTier].label}</b>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", borderRadius: 8, padding: "6px 10px", fontSize: 14, cursor: "pointer", fontWeight: 700 }}>✕</button>
        </div>
        <div style={{ padding: "16px" }}>
          {tierKeys.map((key, idx) => {
            const t = VENDOR_TIERS[key];
            const isCurrent = key === currentTier;
            const isLower   = idx < currentIdx;
            return (
              <div key={key} style={{ background: isCurrent ? t.bg : "#fff", border: `2px solid ${isCurrent ? t.color : "#ede9fe"}`, borderRadius: 16, padding: "16px", marginBottom: 12, opacity: isLower ? 0.5 : 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 22 }}>{t.icon}</span>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: t.color }}>{t.label}</div>
                      <div style={{ fontSize: 12, color: "#78716c" }}>{t.price}</div>
                    </div>
                  </div>
                  {isCurrent
                    ? <span style={{ background: t.color, color: "#fff", borderRadius: 100, padding: "3px 10px", fontSize: 11, fontWeight: 700 }}>Current</span>
                    : !isLower && <button onClick={() => { onSelect(key); onClose(); }} style={{ background: t.color, color: "#fff", border: "none", borderRadius: 10, padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                        {key === "starter" ? "Downgrade" : "Upgrade"}
                      </button>
                  }
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {t.perks.map((p, i) => p.startsWith("~") ? (
                    <div key={i} style={{ fontSize: 10, fontWeight: 800, color: t.color, textTransform: "uppercase", letterSpacing: "0.07em", marginTop: i === 0 ? 0 : 8, marginBottom: 2, paddingBottom: 4, borderBottom: `1px solid ${t.border}` }}>{p.slice(1)}</div>
                  ) : (
                    <div key={p} style={{ fontSize: 12, color: "#374151", display: "flex", gap: 6 }}><span style={{ color: t.color, fontWeight: 700, flexShrink: 0 }}>✓</span> {p}</div>
                  ))}
                  {t.blocked.length > 0 && (
                    <div style={{ fontSize: 10, fontWeight: 800, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.07em", marginTop: 8, marginBottom: 2, paddingBottom: 4, borderBottom: "1px solid #f3f4f6" }}>Not Included</div>
                  )}
                  {t.blocked.map(p => (
                    <div key={p} style={{ fontSize: 12, color: "#9ca3af", display: "flex", gap: 6 }}><span style={{ flexShrink: 0 }}>✗</span> {p}</div>
                  ))}
                </div>
              </div>
            );
          })}
          <div style={{ textAlign: "center", fontSize: 11, color: "#9ca3af", marginTop: 4 }}>🔒 All transactions and communications stay within Cherylé</div>
        </div>
      </div>
    </div>
  );
}

function TierUpgradeModal({ currentTier, onSelect, onClose }) {
  const tierKeys = ["guest", "basic", "verified", "premium"];
  const currentIdx = tierKeys.indexOf(currentTier);

  const overlay = {
    position: "fixed", inset: 0, background: "rgba(15,5,30,0.75)",
    zIndex: 300, display: "flex", alignItems: "flex-start",
    justifyContent: "center", overflowY: "auto", padding: "20px 0 40px",
  };
  const sheet = {
    background: "#f5f3ff", borderRadius: 22,
    width: "100%", maxWidth: 420, margin: "0 12px",
    boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
    fontFamily: "system-ui, sans-serif", overflow: "hidden",
  };

  return (
    <div style={overlay} onClick={onClose}>
      <div style={sheet} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ background: "#1e0a38", padding: "20px 20px 18px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 900, color: "#d97706" }}>Membership Tiers</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginTop: 4 }}>
              Current: <b style={{ color: "#fff" }}>{TIERS[currentTier].icon} {TIERS[currentTier].label}</b>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", borderRadius: 8, padding: "6px 10px", fontSize: 14, cursor: "pointer", fontWeight: 700 }}>✕</button>
        </div>

        <div style={{ padding: "16px" }}>
          {tierKeys.map((key, idx) => {
            const t = TIERS[key];
            const isCurrent = key === currentTier;
            const isLower = idx < currentIdx;
            return (
              <div key={key} style={{
                background: isCurrent ? t.bg : "#fff",
                border: `2px solid ${isCurrent ? t.color : "#ede9fe"}`,
                borderRadius: 16, padding: "16px", marginBottom: 12,
                opacity: isLower ? 0.5 : 1,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 22 }}>{t.icon}</span>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: t.color }}>{t.label}</div>
                      <div style={{ fontSize: 12, color: "#78716c" }}>{t.price}</div>
                    </div>
                  </div>
                  {isCurrent
                    ? <span style={{ background: t.color, color: "#fff", borderRadius: 100, padding: "3px 10px", fontSize: 11, fontWeight: 700 }}>Current</span>
                    : !isLower && <button onClick={() => { onSelect(key); onClose(); }} style={{ background: t.color, color: "#fff", border: "none", borderRadius: 10, padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Upgrade</button>
                  }
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {t.perks.map((p, i) => p.startsWith("~") ? (
                    <div key={i} style={{ fontSize: 10, fontWeight: 800, color: t.color, textTransform: "uppercase", letterSpacing: "0.07em", marginTop: i === 0 ? 0 : 8, marginBottom: 2, paddingBottom: 4, borderBottom: `1px solid ${t.border}` }}>
                      {p.slice(1)}
                    </div>
                  ) : (
                    <div key={p} style={{ fontSize: 12, color: "#374151", display: "flex", gap: 6 }}>
                      <span style={{ color: t.color, fontWeight: 700, flexShrink: 0 }}>✓</span> {p}
                    </div>
                  ))}
                  {t.blocked.length > 0 && (
                    <div style={{ fontSize: 10, fontWeight: 800, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.07em", marginTop: 8, marginBottom: 2, paddingBottom: 4, borderBottom: "1px solid #f3f4f6" }}>
                      Not Included
                    </div>
                  )}
                  {t.blocked.map(p => (
                    <div key={p} style={{ fontSize: 12, color: "#9ca3af", display: "flex", gap: 6 }}>
                      <span style={{ flexShrink: 0 }}>✗</span> {p}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <div style={{ textAlign: "center", fontSize: 11, color: "#9ca3af", marginTop: 4 }}>
            🔒 All transactions and communications stay within Cherylé
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Customer Login Screen ─────────────────────────────────
function CustomerLoginScreen({ onLogin, onBack }) {
  const [mode, setMode] = useState("login");
  const [profileMode, setProfileMode] = useState(false);
  const [profileStep, setProfileStep] = useState(1);
  const [form, setForm] = useState({
    email: "", password: "", name: "", confirmPassword: "",
    firstName: "", lastName: "", phone: "", dob: "", gender: "",
    address: "", city: "", state: "", zip: "",
    churchName: "", denomination: "", pastorName: "",
    yearsAsMember: "1 year", activeInMinistry: "",
    referral: "", bio: "",
    agreeGuidelines: false, agreeTerms: false,
  });
  const [error, setError] = useState("");
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoverySent, setRecoverySent] = useState("");
  const [legalModal, setLegalModal] = useState(null);

  function set(f, v) { setForm(p => ({ ...p, [f]: v })); setError(""); setRecoverySent(""); }

  function handleRecovery(method) {
    if (method === "email" && !form.email.trim()) {
      setRecoverySent("");
      return setError("Enter your email address first, then choose Email Reset Link.");
    }
    setError("");
    setRecoverySent(method);
  }

  function handleSubmit() {
    if (!form.email.trim()) return setError("Email is required.");
    if (!form.password) return setError("Password is required.");
    if (mode === "signup") {
      if (!form.name.trim()) return setError("Name is required.");
      if (form.password.length < 6) return setError("Password must be at least 6 characters.");
      if (form.password !== form.confirmPassword) return setError("Passwords do not match.");
      setProfileMode(true);
      return;
    }
    onLogin(form.name || form.email.split("@")[0]);
  }

  function validateProfileStep() {
    if (profileStep === 1) {
      if (!form.firstName.trim()) return "First name is required.";
      if (!form.lastName.trim())  return "Last name is required.";
      if (!form.phone.trim())     return "Phone number is required.";
      if (!form.dob)              return "Date of birth is required.";
    }
    if (profileStep === 2) {
      if (!form.address.trim()) return "Street address is required.";
      if (!form.city.trim())    return "City is required.";
      if (!form.state.trim())   return "State is required.";
      if (!form.zip.trim())     return "ZIP code is required.";
    }
    if (profileStep === 3) {
      if (!form.churchName.trim()) return "Church name is required.";
      if (!form.denomination)      return "Please select a denomination.";
      if (!form.pastorName.trim()) return "Pastor's name is required.";
      if (!form.activeInMinistry)  return "Please indicate ministry involvement.";
    }
    if (profileStep === 4) {
      if (!form.agreeGuidelines) return "You must agree to the Community Guidelines.";
      if (!form.agreeTerms)      return "You must agree to the Terms of Service.";
    }
    return null;
  }

  function nextProfileStep() {
    const err = validateProfileStep();
    if (err) return setError(err);
    if (profileStep < 4) { setProfileStep(s => s + 1); setError(""); }
    else onLogin(form.name || form.email.split("@")[0], true);
  }

  const cl = {
    wrap: {
      fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
      background: "#f5f3ff", height: "100svh", overflow: "hidden", maxWidth: 430,
      margin: "0 auto", display: "flex", flexDirection: "column",
      boxShadow: "0 0 60px rgba(0,0,0,0.12)",
    },
    header: {
      background: "#1e0a38", padding: "18px 20px",
      display: "flex", alignItems: "center", gap: 12,
      position: "relative", overflow: "hidden",
    },
    glow: {
      position: "absolute", inset: 0,
      backgroundImage: "radial-gradient(circle at 70% 50%, rgba(109,40,217,0.4) 0%, transparent 60%)",
      pointerEvents: "none",
    },
    backBtn: {
      background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)",
      color: "#fff", borderRadius: 10, padding: "6px 10px", fontSize: 16,
      cursor: "pointer", fontFamily: "inherit", position: "relative", zIndex: 1,
    },
    headerTitle: { fontSize: 18, fontWeight: 800, color: "#fff", position: "relative", zIndex: 1 },
    headerSub: { fontSize: 11, color: "rgba(255,255,255,0.45)", position: "relative", zIndex: 1, marginTop: 2, textTransform: "uppercase", letterSpacing: "0.06em" },
    body: { flex: 1, padding: "28px 20px", overflowY: "auto" },
    iconWrap: { textAlign: "center", marginBottom: 24 },
    icon: { fontSize: 52 },
    title: { fontSize: 24, fontWeight: 900, color: "#1e0a38", marginBottom: 6, textAlign: "center", letterSpacing: "-0.02em" },
    sub: { fontSize: 14, color: "#78716c", textAlign: "center", lineHeight: 1.6, marginBottom: 28 },
    toggle: {
      display: "flex", background: "#ede9fe", borderRadius: 12,
      padding: 4, marginBottom: 24,
    },
    toggleBtn: (active) => ({
      flex: 1, padding: "10px", border: "none", borderRadius: 9,
      background: active ? "#6d28d9" : "transparent",
      color: active ? "#fff" : "#78716c",
      fontSize: 14, fontWeight: active ? 700 : 500,
      cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s",
    }),
    label: { fontSize: 12, fontWeight: 600, color: "#1e0a38", display: "block", marginBottom: 5 },
    input: {
      width: "100%", boxSizing: "border-box", padding: "12px 14px",
      fontSize: 15, border: "1.5px solid #ddd6fe", borderRadius: 12,
      fontFamily: "inherit", outline: "none", color: "#1e0a38",
      background: "#fff", marginBottom: 14, transition: "border-color 0.2s",
    },
    error: { background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: "#b91c1c" },
    btn: {
      width: "100%", padding: "14px", background: "#6d28d9",
      color: "#fff", border: "none", borderRadius: 13, fontSize: 16,
      fontFamily: "inherit", fontWeight: 700, cursor: "pointer",
      boxShadow: "0 4px 14px rgba(109,40,217,0.35)", marginTop: 4,
    },
    divider: { textAlign: "center", fontSize: 12, color: "#9ca3af", margin: "20px 0" },
    privacyNote: {
      background: "#f5f3ff", border: "1px solid #ddd6fe", borderRadius: 12,
      padding: "12px 14px", marginTop: 20, fontSize: 12, color: "#6d28d9",
      lineHeight: 1.6, fontWeight: 500,
    },
    recoveryPanel: {
      background: "#fff", border: "1px solid #ddd6fe", borderRadius: 12,
      padding: "14px", margin: "12px 0 16px", textAlign: "left",
      boxShadow: "0 8px 18px rgba(109,40,217,0.08)",
    },
    recoveryTitle: { fontSize: 14, fontWeight: 800, color: "#1e0a38", marginBottom: 4 },
    recoveryText: { fontSize: 12, color: "#78716c", lineHeight: 1.5, marginBottom: 12 },
    recoveryRow: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
    recoveryBtn: {
      padding: "10px", border: "1px solid #ddd6fe", borderRadius: 10,
      background: "#f5f3ff", color: "#6d28d9", fontSize: 12, fontWeight: 700,
      cursor: "pointer", fontFamily: "inherit",
    },
    recoverySuccess: {
      background: "#ecfdf5", border: "1px solid #bbf7d0", borderRadius: 10,
      padding: "10px 12px", color: "#047857", fontSize: 12, lineHeight: 1.5,
    },
  };

  if (profileMode) {
    const stepTitles = ["Personal Info", "Home Address", "Faith & Church", "Final Steps"];
    return (
      <div style={cl.wrap}>
        <div style={cl.header}>
          <div style={cl.glow} />
          <button style={cl.backBtn} onClick={() => { if (profileStep > 1) { setProfileStep(s => s - 1); setError(""); } else { setProfileMode(false); } }}>←</button>
          <div>
            <div style={cl.headerTitle}>Create Your Profile</div>
            <div style={cl.headerSub}>Step {profileStep} of 4 — {stepTitles[profileStep - 1]}</div>
          </div>
        </div>
        <div style={{ background: "#e2e8f0", height: 4 }}>
          <div style={{ height: "100%", background: "linear-gradient(90deg,#6d28d9,#a855f7)", borderRadius: 4, transition: "width 0.4s", width: `${(profileStep / 4) * 100}%` }} />
        </div>
        <div style={{ ...cl.body, overflowY: "auto" }}>

          {profileStep === 1 && (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6d28d9", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>Step 1 of 4</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#1e0a38", marginBottom: 16 }}>Personal Information</div>
              <div style={{ display: "flex", gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <label style={cl.label}>First Name *</label>
                  <input style={cl.input} placeholder="First" value={form.firstName} onChange={e => set("firstName", e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={cl.label}>Last Name *</label>
                  <input style={cl.input} placeholder="Last" value={form.lastName} onChange={e => set("lastName", e.target.value)} />
                </div>
              </div>
              <label style={cl.label}>Phone Number *</label>
              <input style={cl.input} type="tel" placeholder="(   )   -    " value={form.phone} onChange={e => set("phone", e.target.value)} />
              <div style={{ display: "flex", gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <label style={cl.label}>Date of Birth *</label>
                  <input style={cl.input} type="date" value={form.dob} onChange={e => set("dob", e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={cl.label}>Gender</label>
                  <select style={cl.input} value={form.gender} onChange={e => set("gender", e.target.value)}>
                    <option value="">Prefer not to say</option>
                    <option>Male</option><option>Female</option><option>Non-binary</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {profileStep === 2 && (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6d28d9", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>Step 2 of 4</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#1e0a38", marginBottom: 16 }}>Home Address</div>
              <label style={cl.label}>Street Address *</label>
              <input style={cl.input} placeholder="123 Main St" value={form.address} onChange={e => set("address", e.target.value)} />
              <label style={cl.label}>City *</label>
              <input style={cl.input} placeholder="City" value={form.city} onChange={e => set("city", e.target.value)} />
              <div style={{ display: "flex", gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <label style={cl.label}>State *</label>
                  <input style={cl.input} placeholder="TX" maxLength={2} value={form.state} onChange={e => set("state", e.target.value.toUpperCase())} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={cl.label}>ZIP Code *</label>
                  <input style={cl.input} placeholder="75001" maxLength={10} value={form.zip} onChange={e => set("zip", e.target.value)} />
                </div>
              </div>
            </>
          )}

          {profileStep === 3 && (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6d28d9", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>Step 3 of 4</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#1e0a38", marginBottom: 16 }}>Faith & Church</div>
              <label style={cl.label}>Church Name *</label>
              <input style={cl.input} placeholder="e.g. Grace Community Church" value={form.churchName} onChange={e => set("churchName", e.target.value)} />
              <label style={cl.label}>Denomination *</label>
              <select style={cl.input} value={form.denomination} onChange={e => set("denomination", e.target.value)}>
                <option value="">Select denomination...</option>
                {DENOMINATIONS.map(d => <option key={d}>{d}</option>)}
              </select>
              <label style={cl.label}>Pastor's Name *</label>
              <input style={cl.input} placeholder="Your pastor's full name" value={form.pastorName} onChange={e => set("pastorName", e.target.value)} />
              <div style={{ display: "flex", gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <label style={cl.label}>Years as Member</label>
                  <select style={cl.input} value={form.yearsAsMember} onChange={e => set("yearsAsMember", e.target.value)}>
                    <option>Less than 1 year</option><option>1 year</option><option>2 years</option>
                    <option>3 years</option><option>4 years</option><option>5+ years</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={cl.label}>Active in Ministry? *</label>
                  <select style={cl.input} value={form.activeInMinistry} onChange={e => set("activeInMinistry", e.target.value)}>
                    <option value="">Select...</option><option>Yes</option><option>No</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {profileStep === 4 && (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6d28d9", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>Step 4 of 4</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#1e0a38", marginBottom: 16 }}>Final Steps</div>
              <label style={cl.label}>How did you hear about Cherylé?</label>
              <select style={cl.input} value={form.referral} onChange={e => set("referral", e.target.value)}>
                <option value="">Select...</option>
                {REFERRAL_SOURCES.map(r => <option key={r}>{r}</option>)}
              </select>
              <label style={cl.label}>About You (optional)</label>
              <textarea style={{ ...cl.input, resize: "vertical", minHeight: 80 }} placeholder="Share a little about yourself..." value={form.bio} onChange={e => set("bio", e.target.value)} />
              <div style={{ fontSize: 11, fontWeight: 700, color: "#78716c", letterSpacing: "0.1em", textTransform: "uppercase", borderBottom: "1px solid #e5e7eb", paddingBottom: 6, marginBottom: 14 }}>Community Agreement</div>
              <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.5, marginBottom: 14 }}>
                Please read and confirm each agreement. You must scroll through the full document before accepting.
              </div>

              {/* Community Guidelines */}
              <div style={{ background: "#fafaf8", border: `1.5px solid ${form.agreeGuidelines ? "#86efac" : "#ddd6fe"}`, borderRadius: 13, padding: "13px 14px", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <div style={{ width: 20, height: 20, borderRadius: 5, background: form.agreeGuidelines ? "#166534" : "#e5e7eb", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                    {form.agreeGuidelines && <span style={{ color: "#fff", fontSize: 12, fontWeight: 800 }}>✓</span>}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#1e0a38", marginBottom: 2 }}>Community Guidelines</div>
                    <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.5 }}>Respect, honest communication, review standards, and member conduct expectations.</div>
                    <button
                      onClick={() => setLegalModal({ doc: "customer_guidelines", field: "agreeGuidelines" })}
                      style={{ marginTop: 8, background: form.agreeGuidelines ? "#f0fdf4" : "#6d28d9", color: form.agreeGuidelines ? "#166534" : "#fff", border: form.agreeGuidelines ? "1px solid #86efac" : "none", borderRadius: 8, padding: "6px 13px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                    >
                      {form.agreeGuidelines ? "✓ Agreed — Read Again" : "Read & Agree →"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Terms & Privacy */}
              <div style={{ background: "#fafaf8", border: `1.5px solid ${form.agreeTerms ? "#86efac" : "#ddd6fe"}`, borderRadius: 13, padding: "13px 14px", marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <div style={{ width: 20, height: 20, borderRadius: 5, background: form.agreeTerms ? "#166534" : "#e5e7eb", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                    {form.agreeTerms && <span style={{ color: "#fff", fontSize: 12, fontWeight: 800 }}>✓</span>}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#1e0a38", marginBottom: 2 }}>Terms of Service & Privacy Policy</div>
                    <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.5 }}>Platform rules, payment terms, dispute resolution, data collection, and your privacy rights.</div>
                    <button
                      onClick={() => setLegalModal({ doc: "customer_terms", field: "agreeTerms" })}
                      style={{ marginTop: 8, background: form.agreeTerms ? "#f0fdf4" : "#6d28d9", color: form.agreeTerms ? "#166534" : "#fff", border: form.agreeTerms ? "1px solid #86efac" : "none", borderRadius: 8, padding: "6px 13px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                    >
                      {form.agreeTerms ? "✓ Agreed — Read Again" : "Read & Agree →"}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {error && <div style={cl.error}>⚠️ {error}</div>}
          <button style={cl.btn} onClick={nextProfileStep}>
            {profileStep < 4 ? "Next →" : "Complete Profile →"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={cl.wrap}>
      {legalModal && <LegalDocModal docKey={legalModal.doc} onAgree={() => set(legalModal.field, true)} onClose={() => setLegalModal(null)} />}
      <div style={cl.header}>
        <div style={cl.glow} />
        <button style={cl.backBtn} onClick={onBack}>←</button>
        <div>
          <div style={cl.headerTitle}>Cherylé</div>
          <div style={cl.headerSub}>Customer Portal</div>
        </div>
      </div>

      <div style={cl.body}>
        <div style={cl.iconWrap}><div style={cl.icon}>🙏</div></div>
        <div style={cl.title}>{mode === "login" ? "Welcome Back" : "Create Account"}</div>
        <div style={cl.sub}>
          {mode === "login"
            ? "Sign in to access your personalized directory and messaging."
            : "Join Cherylé and connect with trusted providers in your community."}
        </div>

        <div style={cl.toggle}>
          <button style={cl.toggleBtn(mode === "login")} onClick={() => { setMode("login"); setError(""); }}>Sign In</button>
          <button style={cl.toggleBtn(mode === "signup")} onClick={() => { setMode("signup"); setError(""); }}>Create Account</button>
        </div>

        {mode === "signup" && (
          <>
            <label style={cl.label}>Full Name</label>
            <input style={cl.input} placeholder="Your full name" value={form.name} onChange={e => set("name", e.target.value)} />
          </>
        )}

        <label style={cl.label}>Email Address</label>
        <input style={cl.input} type="email" placeholder="you@email.com" value={form.email} onChange={e => set("email", e.target.value)} />

        <label style={cl.label}>Password</label>
        <input style={cl.input} type="password" placeholder="••••••••" value={form.password} onChange={e => set("password", e.target.value)} />

        {mode === "signup" && (
          <>
            <label style={cl.label}>Confirm Password</label>
            <input style={cl.input} type="password" placeholder="••••••••" value={form.confirmPassword} onChange={e => set("confirmPassword", e.target.value)} />
          </>
        )}

        {error && <div style={cl.error}>⚠️ {error}</div>}

        <button style={cl.btn} onClick={handleSubmit}>
          {mode === "login" ? "Sign In →" : "Create My Account →"}
        </button>

        {mode === "login" && (
          <div style={cl.divider}>
            <button
              type="button"
              onClick={() => { setRecoveryOpen(v => !v); setError(""); setRecoverySent(""); }}
              style={{ cursor: "pointer", color: "#6d28d9", fontWeight: 600, background: "none", border: "none", padding: 0, font: "inherit" }}
            >
              Forgot your password?
            </button>
          </div>
        )}

        {mode === "login" && recoveryOpen && (
          <div style={cl.recoveryPanel}>
            <div style={cl.recoveryTitle}>Choose a recovery option</div>
            <div style={cl.recoveryText}>We can send a reset link to your email or a recovery code to the phone number on your account.</div>
            {recoverySent ? (
              <div style={cl.recoverySuccess}>
                {recoverySent === "email"
                  ? `Password reset link queued for ${form.email.trim()}.`
                  : "Recovery code queued for the phone number on your account."}
              </div>
            ) : (
              <div style={cl.recoveryRow}>
                <button type="button" style={cl.recoveryBtn} onClick={() => handleRecovery("email")}>Email Reset Link</button>
                <button type="button" style={cl.recoveryBtn} onClick={() => handleRecovery("text")}>Text Recovery Code</button>
              </div>
            )}
          </div>
        )}

        <div style={cl.privacyNote}>
          🔒 <b>Privacy Guarantee:</b> Your personal information is never shared outside of Cherylé. All messages stay within the app.
        </div>
      </div>
    </div>
  );
}

function LandingScreen({ onSelect }) {
  const ls = {
    wrap: {
      fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
      background: C.dark,
      height: "100svh",
      maxWidth: 430,
      margin: "0 auto",
      display: "flex",
      flexDirection: "column",
      boxShadow: "0 0 60px rgba(0,0,0,0.2)",
      position: "relative",
      overflow: "hidden",
    },
    glow: {
      position: "absolute",
      top: "-80px",
      left: "50%",
      transform: "translateX(-50%)",
      width: 400,
      height: 400,
      borderRadius: "50%",
      background: "radial-gradient(circle, rgba(109,40,217,0.5) 0%, transparent 70%)",
      pointerEvents: "none",
    },
    glowBottom: {
      position: "absolute",
      bottom: "-100px",
      left: "50%",
      transform: "translateX(-50%)",
      width: 500,
      height: 300,
      borderRadius: "50%",
      background: "radial-gradient(circle, rgba(217,119,6,0.15) 0%, transparent 70%)",
      pointerEvents: "none",
    },
    hero: {
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "40px 28px 28px",
      position: "relative",
      zIndex: 1,
      overflowY: "auto",
    },
    crossWrap: {
      width: 72,
      height: 72,
      borderRadius: 22,
      background: "rgba(109,40,217,0.25)",
      border: "1px solid rgba(22,101,52,0.5)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 34,
      marginBottom: 24,
      boxShadow: "0 0 30px rgba(109,40,217,0.35)",
    },
    title: {
      fontSize: 36,
      fontWeight: 900,
      color: C.gold,
      letterSpacing: "0.08em",
      margin: 0,
      lineHeight: 1,
    },
    subtitle: {
      fontSize: 13,
      color: "rgba(255,255,255,0.45)",
      marginTop: 8,
      letterSpacing: "0.1em",
      textTransform: "uppercase",
      fontWeight: 500,
    },
    divider: {
      width: 40,
      height: 2,
      background: "rgba(255,255,255,0.1)",
      borderRadius: 2,
      margin: "28px 0 24px",
    },
    prompt: {
      fontSize: 18,
      fontWeight: 700,
      color: "#fff",
      marginBottom: 6,
      textAlign: "center",
    },
    promptSub: {
      fontSize: 13,
      color: "rgba(255,255,255,0.4)",
      textAlign: "center",
      lineHeight: 1.5,
      marginBottom: 20,
    },
    cards: {
      width: "100%",
      display: "flex",
      flexDirection: "column",
      gap: 14,
    },
    card: (accent) => ({
      background: "rgba(255,255,255,0.05)",
      border: `1px solid ${accent}40`,
      borderRadius: 20,
      padding: "20px 22px",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      gap: 18,
      transition: "background 0.2s, transform 0.15s",
      backdropFilter: "blur(8px)",
    }),
    iconBox: (accent) => ({
      width: 52,
      height: 52,
      borderRadius: 15,
      background: `${accent}22`,
      border: `1px solid ${accent}44`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 26,
      flexShrink: 0,
    }),
    cardText: {
      flex: 1,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: 700,
      color: "#fff",
      marginBottom: 3,
    },
    cardDesc: {
      fontSize: 12,
      color: "rgba(255,255,255,0.45)",
      lineHeight: 1.5,
      fontWeight: 500,
    },
    arrow: {
      fontSize: 18,
      color: "rgba(255,255,255,0.25)",
      flexShrink: 0,
    },
    footer: {
      textAlign: "center",
      padding: "20px 28px 36px",
      fontSize: 11,
      color: "rgba(255,255,255,0.2)",
      letterSpacing: "0.04em",
      position: "relative",
      zIndex: 1,
    },
  };

  return (
    <div style={ls.wrap}>
      <div style={ls.glow} />
      <div style={ls.glowBottom} />

      <div style={ls.hero}>
        <div style={ls.crossWrap}>✝️</div>
        <h1 style={ls.title}>Cherylé</h1>
        <p style={ls.subtitle}>Built from one need, designed for every need</p>

        <div style={ls.divider} />

        <p style={ls.prompt}>How would you like to join?</p>
        <p style={ls.promptSub}>Choose your role to get started.</p>

        <div style={ls.cards}>
          <div style={ls.card("#d97706")} onClick={() => onSelect("customer")}>
            <div style={ls.cardText}>
              <div style={ls.cardTitle}>Customer Login</div>
              <div style={ls.cardDesc}>Find trusted, verified Christian service providers near you.</div>
            </div>
            <span style={ls.arrow}>›</span>
          </div>

          <div style={ls.card("#d97706")} onClick={() => onSelect("provider")}>
            <div style={ls.cardText}>
              <div style={ls.cardTitle}>Service Provider</div>
              <div style={ls.cardDesc}>List your services and get verified by your church community.</div>
            </div>
            <span style={ls.arrow}>›</span>
          </div>

        </div>

      </div>

      <button
        onClick={() => onSelect("guest_choice")}
        style={{
          background: "none", border: "none", cursor: "pointer",
          color: "rgba(255,255,255,0.35)", fontSize: 13, fontWeight: 500,
          fontFamily: "inherit", padding: "4px 0 0",
          textDecoration: "underline", textDecorationColor: "rgba(255,255,255,0.15)",
          position: "relative", zIndex: 1,
        }}
      >
        Continue as Guest
      </button>

      <div style={ls.footer}>Faith · Community · Trust</div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  ONBOARDING SCREEN
// ══════════════════════════════════════════════════════════
function OnboardingScreen({ onComplete }) {
  const [step, setStep] = useState(0);
  const steps = [
    { icon: "✝️", title: "Welcome to Cherylé", body: "Built from one need, designed for every need — a faith-based marketplace connecting families with trusted, church-verified service providers." },
    { icon: "🔍", title: "How It Works", body: "Browse providers near you, post a job on the board, receive quotes, and hire with confidence — all within your church community." },
    { icon: "⭐", title: "Your Membership", body: "You're a Basic Member — free forever. Upgrade to Verified (free with church confirmation) or Premium for $9.99/mo." },
  ];
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", background: "#1e0a38", height: "100svh", overflow: "hidden", maxWidth: 430, margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "60px 32px 48px", textAlign: "center", boxShadow: "0 0 60px rgba(0,0,0,0.2)", position: "relative" }}>
      <button onClick={onComplete} style={{ position: "absolute", top: 20, right: 20, background: "rgba(255,255,255,0.1)", border: "none", color: "rgba(255,255,255,0.5)", borderRadius: 8, padding: "6px 14px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>Skip</button>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: 80, marginBottom: 32, lineHeight: 1 }}>{steps[step].icon}</div>
        <div style={{ fontSize: 26, fontWeight: 900, color: "#fff", marginBottom: 16, lineHeight: 1.2, letterSpacing: "-0.02em" }}>{steps[step].title}</div>
        <div style={{ fontSize: 15, color: "rgba(255,255,255,0.65)", lineHeight: 1.7, maxWidth: 300 }}>{steps[step].body}</div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 32 }}>
        {steps.map((_, i) => (
          <div key={i} style={{ width: i === step ? 24 : 8, height: 8, borderRadius: 4, background: i === step ? "#d97706" : "rgba(255,255,255,0.25)", transition: "all 0.3s" }} />
        ))}
      </div>
      <button onClick={() => step < steps.length - 1 ? setStep(s => s + 1) : onComplete()} style={{ width: "100%", padding: "16px", background: "#d97706", color: "#fff", border: "none", borderRadius: 14, fontSize: 17, fontFamily: "inherit", fontWeight: 800, cursor: "pointer", boxShadow: "0 6px 20px rgba(217,119,6,0.4)" }}>
        {step < steps.length - 1 ? "Next →" : "Get Started ✓"}
      </button>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  NOTIFICATIONS PANEL
// ══════════════════════════════════════════════════════════
function NotificationsPanel({ notifications, onMarkAllRead, onClose }) {
  const unreadCount = notifications.filter(n => !n.read).length;
  const typeStyle = {
    quote:    { bg: "#ede9fe", color: "#6d28d9" },
    accepted: { bg: "#dcfce7", color: "#166534" },
    message:  { bg: "#dbeafe", color: "#1e40af" },
    system:   { bg: "#fef3c7", color: "#92400e" },
    review:   { bg: "#fdf4ff", color: "#a21caf" },
    job:      { bg: "#ede9fe", color: "#6d28d9" },
  };
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 500, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={onClose}>
      <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", width: "100%", maxWidth: 430, maxHeight: "80vh", display: "flex", flexDirection: "column", overflow: "hidden" }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: "20px 20px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f3f0ff" }}>
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, color: "#1e0a38" }}>Notifications</div>
            {unreadCount > 0 && <div style={{ fontSize: 12, color: "#78716c", marginTop: 2 }}>{unreadCount} unread</div>}
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {unreadCount > 0 && <button onClick={onMarkAllRead} style={{ fontSize: 12, fontWeight: 700, color: "#6d28d9", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}>Mark all read</button>}
            <button onClick={onClose} style={{ background: "#f5f3ff", border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 16, cursor: "pointer", fontFamily: "inherit" }}>✕</button>
          </div>
        </div>
        <div style={{ overflowY: "auto", flex: 1 }}>
          {notifications.length === 0 ? (
            <div style={{ padding: "48px 24px", textAlign: "center", color: "#78716c", fontSize: 14 }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🔔</div>
              No notifications yet.
            </div>
          ) : notifications.map(n => {
            const ts = typeStyle[n.type] || { bg: "#f5f5f4", color: "#78716c" };
            return (
              <div key={n.id} style={{ display: "flex", gap: 12, padding: "14px 20px", borderBottom: "1px solid #f5f3ff", background: n.read ? "#fff" : "#faf9ff" }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: ts.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{n.icon}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 2 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#1e0a38" }}>{n.title}</div>
                    {!n.read && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#6d28d9", flexShrink: 0, marginTop: 5 }} />}
                  </div>
                  <div style={{ fontSize: 13, color: "#78716c", lineHeight: 1.5 }}>{n.body}</div>
                  <div style={{ fontSize: 11, color: "#a8a29e", marginTop: 4 }}>{n.time}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  LEAVE REVIEW MODAL
// ══════════════════════════════════════════════════════════
// type "ctv" = customer reviews vendor | type "vtc" = vendor reviews customer
function LeaveReviewModal({ subject, jobId, type = "ctv", onSubmit, onClose }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [mediaType, setMediaType] = useState("text");
  const [submitted, setSubmitted] = useState(false);
  const labels = ["", "😞 Poor", "😐 Fair", "🙂 Good", "😊 Great", "🌟 Excellent!"];
  const isVtc = type === "vtc";
  const title = isVtc ? "Review Your Client" : "Rate Your Experience";
  const subtitle = isVtc ? `How was working with ${subject.name}?` : `How did ${subject.name} do?`;
  const placeholder = isVtc ? "Share your experience working with this client..." : "Share your experience with this vendor...";
  const successMsg = isVtc ? "Client review saved. It will appear once they review you too." : "Your review has been saved. It will appear once the vendor reviews you too.";
  const mediaOpts = [{ id: "text", icon: "✍️", label: "Text", pts: "+1x" }, { id: "photo", icon: "📷", label: "Photo", pts: "+1.5x" }, { id: "video", icon: "🎥", label: "Video", pts: "+2x" }];

  if (submitted) return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
      <div style={{ background: "#fff", borderRadius: 20, padding: "36px 28px", textAlign: "center", maxWidth: 300, margin: "0 20px" }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 52, marginBottom: 12 }}>🌟</div>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#1e0a38", marginBottom: 8 }}>Review Submitted!</div>
        <div style={{ fontSize: 14, color: "#78716c", lineHeight: 1.6 }}>{successMsg}</div>
        <button onClick={onClose} style={{ marginTop: 20, width: "100%", padding: "13px", background: "#6d28d9", color: "#fff", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Done</button>
      </div>
    </div>
  );

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 500, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={onClose}>
      <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", width: "100%", maxWidth: 430, padding: "24px 24px 44px" }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 17, fontWeight: 800, color: "#1e0a38", marginBottom: 4 }}>{title}</div>
        <div style={{ fontSize: 13, color: "#78716c", marginBottom: 20 }}>{subtitle}</div>
        <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 8 }}>
          {[1,2,3,4,5].map(s => (
            <span key={s} style={{ fontSize: 42, cursor: "pointer", color: s <= (hover || rating) ? "#d97706" : "#e7e5e4", transition: "color 0.1s", userSelect: "none" }}
              onClick={() => setRating(s)} onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)}>★</span>
          ))}
        </div>
        {rating > 0 && <div style={{ textAlign: "center", fontSize: 14, fontWeight: 600, color: "#d97706", marginBottom: 12 }}>{labels[rating]}</div>}
        {/* Review media type — impacts score weight */}
        <div style={{ marginBottom: 14, marginTop: rating > 0 ? 0 : 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#78716c", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>Review Type — impacts score</div>
          <div style={{ display: "flex", gap: 8 }}>
            {mediaOpts.map(opt => (
              <button key={opt.id} onClick={() => setMediaType(opt.id)}
                style={{ flex: 1, padding: "9px 4px", border: `2px solid ${mediaType === opt.id ? "#6d28d9" : "#e7e5e4"}`, borderRadius: 10, background: mediaType === opt.id ? "#ede9fe" : "#fafaf8", cursor: "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                <span style={{ fontSize: 20 }}>{opt.icon}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: mediaType === opt.id ? "#6d28d9" : "#78716c" }}>{opt.label}</span>
                <span style={{ fontSize: 10, color: mediaType === opt.id ? "#7c3aed" : "#a8a29e", fontWeight: 600 }}>{opt.pts}</span>
              </button>
            ))}
          </div>
        </div>
        <textarea
          style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", fontSize: 14, border: "1.5px solid #ddd6fe", borderRadius: 12, fontFamily: "inherit", outline: "none", color: "#1e0a38", resize: "vertical", minHeight: 80, marginBottom: 16 }}
          placeholder={placeholder}
          value={text} onChange={e => setText(e.target.value)}
        />
        <button
          disabled={rating === 0}
          onClick={() => {
            onSubmit({
              jobId,
              type,
              mediaType,
              vendorId:     isVtc ? undefined : subject.id,
              vendorName:   isVtc ? subject.vendorName || subject.businessName || subject.name : (subject.name || subject.businessName),
              customerName: isVtc ? subject.name : undefined,
              author:       isVtc ? (subject.vendorName || subject.businessName || "Vendor") : "You",
              rating,
              text: text.trim(),
              date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
            });
            setSubmitted(true);
          }}
          style={{ width: "100%", padding: "14px", background: rating === 0 ? "#e7e5e4" : "#6d28d9", color: rating === 0 ? "#a8a29e" : "#fff", border: "none", borderRadius: 13, fontSize: 15, fontWeight: 700, cursor: rating === 0 ? "not-allowed" : "pointer", fontFamily: "inherit" }}
        >Submit Review</button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  COMMUNITY FEED DATA
// ══════════════════════════════════════════════════════════
const FEED_POSTS = [
  { id: 1,  type: "welcome",       author: "Cherylé",            avatar: "✝️", avatarBg: "#6d28d9", avatarColor: "#fff", church: "Official", verified: true,  time: "Pinned", text: "Welcome home. 🙏\n\nThis is a safe, faith-filled space for our community to pray together, share testimonies, encourage one another, and connect with trusted hands that do faithful work.\n\nYou belong here. Post freely, love boldly, and build together.", likes: 142, comments: 58, liked: true },
  { id: 2,  type: "prayer_request",author: "Anita B.",              avatar: "🙏🏽", avatarBg: "#fce7f3", church: "Grace Community Church",  verified: true,  time: "5m ago",  text: "Please keep my husband in your prayers. He has a major surgery this Thursday and we are trusting God for a full recovery. We believe He is the healer and we are standing on His Word. Thank you, family. 💜", likes: 61, comments: 24, liked: false },
  { id: 3,  type: "testimony",     author: "Marcus T.",             avatar: "👨🏿", avatarBg: "#dbeafe", church: "Cornerstone Baptist",      verified: true,  time: "1h ago",  text: "I have to testify! I posted a job request on here last month not knowing how I was going to pay for it. A verified vendor reached out, gave me a fair price AND prayed with me before starting. My pipe is fixed and my faith is stronger. God is still moving through His people! 🔥✝️", likes: 88, comments: 31, liked: true },
  { id: 4,  type: "encouragement", author: "Pastor Williams",       avatar: "⛪",  avatarBg: "#fef3c7", church: "New Life Fellowship",       verified: true,  time: "2h ago",  text: "To whoever needs to hear this today — your season of struggle is not your final chapter. God's timing is perfect. Keep showing up, keep praying, keep trusting. The community is with you. 💛 Isaiah 40:31", likes: 114, comments: 43, liked: false },
  { id: 5,  type: "job_request",   author: "Sarah M.",              avatar: "👩🏾", avatarBg: "#fce7f3", church: "Grace Community Church",  verified: true,  time: "3h ago",  text: "Looking for a reliable painter in the Atlanta area. Need 3 bedrooms done before end of month. Budget around $600. Anyone in the community have a recommendation? 🙏", category: "Painter", budget: "$500–$700", urgency: "Within 2 weeks", city: "Atlanta, GA", likes: 4, comments: 7, liked: false },
  { id: 6,  type: "work_showcase", author: "David's Painting Co.",  avatar: "🎨", avatarBg: "#ede9fe", church: "Faith Temple Church",        verified: true,  time: "4h ago",  text: "Just finished this beautiful living room transformation for the Williams family in Decatur. All glory to God! 🙏✨ We're available for bookings this month.", category: "Painter", beforeColor: "#c4b5fd", afterColor: "#7c3aed", beforeLabel: "Before", afterLabel: "After", likes: 34, comments: 12, liked: true },
  { id: 7,  type: "prayer_request",author: "Donna R.",              avatar: "👩🏽", avatarBg: "#fdf4ff", church: "New Life Fellowship",       verified: false, time: "5h ago",  text: "Asking for prayer over my finances and my children. I'm believing for a breakthrough this month. I know this community prays and I didn't know where else to turn. Thank you for being a safe place. 🙏🏽", likes: 77, comments: 39, liked: false },
  { id: 8,  type: "testimony",     author: "Christine Y.",          avatar: "👩🏻", avatarBg: "#f0fdf4", church: "Harvest Church",             verified: true,  time: "6h ago",  text: "Six months ago I was laid off. I joined Cherylé as a vendor just to survive. Today I booked my 20th job through this platform. I'm paying my own bills and tithing again. GIVE HIM THE GLORY. This community changed my life. 🙌🏼", likes: 203, comments: 67, liked: true },
  { id: 9,  type: "encouragement", author: "Deacon Foster",         avatar: "👨🏾", avatarBg: "#ecfdf5", church: "Cornerstone Baptist",      verified: true,  time: "8h ago",  text: "Sunday reminder: You are not too broken. You are not too far gone. You are not too late. Grace is still available. Walk in it today. We love you and so does He. ✝️", likes: 96, comments: 22, liked: false },
  { id: 10, type: "video_review",  author: "Marcus T.",             avatar: "👨🏿", avatarBg: "#dbeafe", church: "Cornerstone Baptist",      verified: true,  time: "1d ago",  text: "Had to share this — Noah's Plumbing came out the same day our pipe burst and saved us. Watch my full video review. Highly recommend to the whole community! ⭐⭐⭐⭐⭐", vendor: "Noah's Plumbing", rating: 5, videoThumbBg: "#1e0a38", likes: 21, comments: 8, liked: false },
  { id: 11, type: "job_request",   author: "Pastor Williams",       avatar: "⛪",  avatarBg: "#fef3c7", church: "New Life Fellowship",       verified: true,  time: "1d ago",  text: "Our church is looking for a caterer for our 25th Anniversary Banquet — 150 guests. Southern food preferred. Full setup and cleanup needed. Event is June 15th.", category: "Catering", budget: "$1,500–$2,500", urgency: "June 15", city: "East Point, GA", likes: 18, comments: 23, liked: false },
  { id: 12, type: "work_showcase", author: "Noah's Plumbing",       avatar: "🚿", avatarBg: "#cffafe", church: "Harvest Church",             verified: true,  time: "1d ago",  text: "Another successful emergency repair! This burst pipe under the kitchen sink could've caused thousands in water damage. We got there in 2 hours. Serving the community is our calling. 🙏", category: "Plumber", beforeColor: "#fca5a5", afterColor: "#86efac", beforeLabel: "Before", afterLabel: "After", likes: 47, comments: 15, liked: false },
];

// ── Industry story definitions (one per trade category) ──
const INDUSTRY_STORIES = [
  { id: "Painter",        label: "Painters",     icon: "🎨",  grad: ["#7c3aed","#a78bfa"] },
  { id: "Mechanic",       label: "Mechanics",    icon: "🔧",  grad: ["#92400e","#fcd34d"] },
  { id: "Landscaper",     label: "Landscapers",  icon: "🌿",  grad: ["#065f46","#6ee7b7"] },
  { id: "Tile & Flooring",label: "Tile",         icon: "🏠",  grad: ["#1e40af","#93c5fd"] },
  { id: "Plumber",        label: "Plumbers",     icon: "🚿",  grad: ["#0e7490","#67e8f9"] },
  { id: "Cleaning",       label: "Cleaning",     icon: "✨",  grad: ["#a21caf","#f0abfc"] },
  { id: "Electrician",    label: "Electric",     icon: "⚡",  grad: ["#854d0e","#fde68a"] },
  { id: "Catering",       label: "Catering",     icon: "🍽️", grad: ["#9a3412","#fdba74"] },
  { id: "HVAC",           label: "HVAC",         icon: "❄️",  grad: ["#0369a1","#7dd3fc"] },
  { id: "Handyman",       label: "Handyman",     icon: "🛠️",  grad: ["#166534","#86efac"] },
  { id: "Roofing",        label: "Roofing",      icon: "🏗️",  grad: ["#991b1b","#fca5a5"] },
  { id: "Carpentry",      label: "Carpentry",    icon: "🪚",  grad: ["#7c2d12","#fdba74"] },
  { id: "Pest Control",   label: "Pest Control", icon: "🐛",  grad: ["#3f6212","#bef264"] },
];

// ══════════════════════════════════════════════════════════
//  STORY VIEWER MODAL
// ══════════════════════════════════════════════════════════
function StoryViewer({ industry, onClose }) {
  const industryVendors = vendors.filter(v => v.category === industry.id);
  const [vendorIdx, setVendorIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const STORY_DURATION = 5000;

  const vendor = industryVendors[vendorIdx];

  // Auto-advance progress bar
  const [, forceRender] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(p => {
        if (p >= 100) {
          if (vendorIdx < industryVendors.length - 1) {
            setVendorIdx(i => i + 1);
            return 0;
          } else {
            onClose();
            return 100;
          }
        }
        return p + (100 / (STORY_DURATION / 100));
      });
    }, 100);
    return () => clearInterval(interval);
  }, [vendorIdx]);

  function prev() { if (vendorIdx > 0) { setVendorIdx(i => i - 1); setProgress(0); } else onClose(); }
  function next() { if (vendorIdx < industryVendors.length - 1) { setVendorIdx(i => i + 1); setProgress(0); } else onClose(); }

  if (!vendor) return null;

  const showcasePosts = FEED_POSTS.filter(p => p.type === "work_showcase" && p.category === industry.id);
  const storyPost = showcasePosts[vendorIdx % showcasePosts.length] || null;

  const gradBg = `linear-gradient(160deg, ${industry.grad[0]}, ${industry.grad[1]})`;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 500, background: "#000", maxWidth: 430, margin: "0 auto", display: "flex", flexDirection: "column" }}>
      {/* Progress bars */}
      <div style={{ display: "flex", gap: 4, padding: "12px 12px 0", position: "absolute", top: 0, left: 0, right: 0, zIndex: 2 }}>
        {industryVendors.map((_, i) => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.3)", overflow: "hidden" }}>
            <div style={{ height: "100%", background: "#fff", width: i < vendorIdx ? "100%" : i === vendorIdx ? `${progress}%` : "0%", transition: i === vendorIdx ? "none" : "none" }} />
          </div>
        ))}
      </div>

      {/* Header */}
      <div style={{ position: "absolute", top: 22, left: 0, right: 0, zIndex: 2, display: "flex", alignItems: "center", gap: 10, padding: "0 14px" }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", background: gradBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{vendor.avatar}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{vendor.name}</div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.6)" }}>⛪ {vendor.church} · {vendor.years}yr member</div>
        </div>
        {vendor.verificationBadge && (() => { const vb = VERIFICATION_BADGES[vendor.verificationBadge]; return <span style={{ fontSize: 10, fontWeight: 700, color: vb.color, background: "rgba(0,0,0,0.35)", border: `1px solid ${vb.border}`, borderRadius: 100, padding: "3px 8px" }}>{vb.icon} {vb.label}</span>; })()}
        <button onClick={onClose} style={{ background: "rgba(255,255,255,0.15)", border: "none", color: "#fff", borderRadius: 8, padding: "6px 10px", fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>✕</button>
      </div>

      {/* Story background / content */}
      <div style={{ flex: 1, background: gradBg, display: "flex", flexDirection: "column", justifyContent: "flex-end", position: "relative" }}>
        {/* Subtle pattern overlay */}
        <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle at 20% 80%, rgba(0,0,0,0.3), transparent 60%)", pointerEvents: "none" }} />

        {/* Category badge */}
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-60%)", textAlign: "center" }}>
          <div style={{ fontSize: 72, marginBottom: 10 }}>{vendor.avatar}</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: "#fff", letterSpacing: "-0.02em" }}>{vendor.name}</div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", marginTop: 4 }}>{vendor.category} · {vendor.rating}★ ({vendor.reviews} reviews)</div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", marginTop: 6 }}>📍 {vendor.distance} mi away</div>
        </div>

        {/* About card at bottom */}
        <div style={{ margin: 16, background: "rgba(0,0,0,0.45)", backdropFilter: "blur(12px)", borderRadius: 16, padding: "14px 16px", position: "relative", zIndex: 1 }}>
          {storyPost && (
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.9)", lineHeight: 1.6, marginBottom: 10 }}>"{storyPost.text}"</div>
          )}
          {!storyPost && (
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.9)", lineHeight: 1.6, marginBottom: 10 }}>"{vendor.about}"</div>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <button style={{ flex: 1, padding: "10px", background: "#d97706", color: "#fff", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              📨 Send Quote
            </button>
            <button style={{ flex: 1, padding: "10px", background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.25)", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              👤 View Profile
            </button>
          </div>
        </div>
      </div>

      {/* Tap zones for prev/next */}
      <div style={{ position: "absolute", inset: 0, display: "flex", zIndex: 1 }}>
        <div style={{ flex: 1 }} onClick={prev} />
        <div style={{ flex: 1 }} onClick={next} />
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  COMMUNITY FEED COMPONENT
// ══════════════════════════════════════════════════════════
function CommunityFeed({ isVendor = false, onQuote, userTier = "basic" }) {
  const isGuest = userTier === "guest";
  const [posts, setPosts] = useState(FEED_POSTS);
  const [showCompose, setShowCompose] = useState(false);
  const [composeType, setComposeType] = useState("prayer_request");
  const [composeText, setComposeText] = useState("");
  const [composeCategory, setComposeCategory] = useState("");
  const [composeBudget, setComposeBudget] = useState("");
  const [composeCity, setComposeCity] = useState("");
  const [filterType, setFilterType] = useState("prayer_request");
  const [activeStory, setActiveStory] = useState(null);

  function toggleLike(id) {
    setPosts(prev => prev.map(p => p.id === id ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 } : p));
  }

  function submitPost() {
    if (!composeText.trim()) return;
    const newPost = {
      id: Date.now(), type: composeType,
      author: isVendor ? "My Business" : "You",
      avatar: isVendor ? "🔧" : "👤", avatarBg: "#ede9fe",
      church: "Your Church", verified: false, time: "Just now",
      text: composeText, category: composeCategory, budget: composeBudget,
      city: composeCity, likes: 0, comments: 0, liked: false,
      ...(composeType === "work_showcase" ? { beforeColor: "#e5e7eb", afterColor: "#d1fae5", beforeLabel: "Before", afterLabel: "After" } : {}),
    };
    setPosts(prev => [newPost, ...prev]);
    setComposeText(""); setComposeCategory(""); setComposeBudget(""); setComposeCity("");
    setShowCompose(false);
  }

  const filtered = posts.filter(p => p.type === filterType);

  const f = {
    wrap: { paddingBottom: 80 },
    storiesBar: { display: "flex", gap: 12, padding: "12px 16px", overflowX: "auto", scrollbarWidth: "none", borderBottom: `1px solid ${C.border}`, background: C.surface },
    storyItem: { display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0, cursor: "pointer" },
    storyRing: { width: 54, height: 54, borderRadius: "50%", background: "linear-gradient(135deg, #6d28d9, #d97706)", padding: 2.5, display: "flex", alignItems: "center", justifyContent: "center" },
    storyInner: { width: "100%", height: "100%", borderRadius: "50%", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 },
    storyLabel: { fontSize: 10, color: C.muted, fontWeight: 600, maxWidth: 56, textAlign: "center", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
    composeBar: { display: "flex", gap: 10, padding: "10px 16px", alignItems: "center", background: C.surface, borderBottom: `1px solid ${C.border}` },
    composeAvatar: { width: 36, height: 36, borderRadius: "50%", background: C.greenBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 },
    composeTrigger: { flex: 1, padding: "9px 14px", fontSize: 13, border: `1.5px solid ${C.border}`, borderRadius: 20, fontFamily: "inherit", outline: "none", color: C.muted, background: "#fafaf8", cursor: "pointer", textAlign: "left" },
    filterBar: { display: "flex", gap: 8, padding: "10px 16px 8px", overflowX: "auto", scrollbarWidth: "none", background: C.surface, borderBottom: `1px solid ${C.border}` },
    filterChip: (active) => ({ whiteSpace: "nowrap", padding: "6px 14px", borderRadius: 100, border: "none", background: active ? C.primary : C.greenBg, color: active ? "#fff" : C.primary, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }),
    card: { background: C.surface, marginTop: 8, borderBottom: `1px solid ${C.border}` },
    cardHeader: { display: "flex", alignItems: "center", gap: 10, padding: "12px 16px 6px" },
    avatarCircle: (bg, color) => ({ width: 42, height: 42, borderRadius: "50%", background: bg || C.greenBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 21, color: color || "inherit", flexShrink: 0 }),
    authorName: { fontSize: 14, fontWeight: 700, color: C.text },
    authorMeta: { fontSize: 11, color: C.muted, marginTop: 2 },
    verifiedBadge: { fontSize: 10, fontWeight: 700, color: C.primary, background: C.greenBg, borderRadius: 100, padding: "2px 7px", marginLeft: 4 },
    typePill: (type) => {
      const map = {
        prayer_request: { bg: "#fce7f3", color: "#9d174d" },
        testimony:      { bg: "#ede9fe", color: "#6d28d9"  },
        encouragement:  { bg: "#fef9c3", color: "#854d0e"  },
        job_request:    { bg: "#fef3c7", color: "#92400e"  },
        work_showcase:  { bg: C.greenBg, color: C.primary  },
        video_review:   { bg: "#dbeafe", color: "#1e40af"  },
        welcome:        { bg: "#f3f0ff", color: "#5b21b6"  },
      };
      const t = map[type] || map.welcome;
      return { fontSize: 10, fontWeight: 700, color: t.color, background: t.bg, borderRadius: 100, padding: "3px 8px", whiteSpace: "nowrap" };
    },
    postText: { fontSize: 14, color: C.text, lineHeight: 1.65, padding: "4px 16px 12px" },
    jobCard: { margin: "0 16px 12px", background: "#faf5ff", border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "12px 14px" },
    jobTags: { display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 },
    jobTag: { fontSize: 11, fontWeight: 600, background: C.greenBg, color: C.primary, borderRadius: 6, padding: "3px 8px" },
    quoteBtn: { width: "100%", padding: "11px", background: C.primary, color: "#fff", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", boxShadow: "0 3px 10px rgba(109,40,217,0.25)" },
    mediaGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3, margin: "0 0 4px" },
    mediaPanel: (bg) => ({ height: 170, background: bg, display: "flex", alignItems: "flex-end", padding: "10px", position: "relative", overflow: "hidden" }),
    mediaLabel: { fontSize: 11, fontWeight: 800, color: "#fff", background: "rgba(0,0,0,0.45)", borderRadius: 6, padding: "3px 8px", backdropFilter: "blur(4px)", position: "relative", zIndex: 1 },
    mediaEmoji: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, opacity: 0.2 },
    videoThumb: (bg) => ({ margin: "0 16px 4px", height: 200, background: bg || C.dark, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", cursor: "pointer" }),
    playBtn: { width: 58, height: 58, borderRadius: "50%", background: "rgba(255,255,255,0.92)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, boxShadow: "0 4px 20px rgba(0,0,0,0.35)", paddingLeft: 4 },
    videoMeta: { position: "absolute", bottom: 12, left: 12, right: 12, display: "flex", justifyContent: "space-between", alignItems: "center" },
    starRow: { display: "flex", alignItems: "center", gap: 6, padding: "4px 16px 10px" },
    engBar: { display: "flex", borderTop: `1px solid ${C.border}` },
    engBtn: (active) => ({ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, padding: "10px 0", border: "none", background: "none", fontSize: 13, fontWeight: 600, color: active ? "#e11d48" : C.muted, cursor: "pointer", fontFamily: "inherit" }),
    composeOverlay: { position: "fixed", inset: 0, background: "rgba(15,5,30,0.75)", zIndex: 300, display: "flex", alignItems: "flex-end", justifyContent: "center" },
    composeSheet: { background: "#fff", borderRadius: "22px 22px 0 0", width: "100%", maxWidth: 430, padding: "20px 20px 36px", maxHeight: "88vh", overflowY: "auto" },
    inp: { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 13, border: `1.5px solid ${C.border}`, borderRadius: 10, fontFamily: "inherit", outline: "none", color: C.text, background: "#fafaf8" },
  };

  const typeLabels = { prayer_request: "🙏 Prayer Request", testimony: "✝️ Testimony", encouragement: "💛 Encouragement", job_request: "📋 Job Request", work_showcase: "🖼️ Work Showcase", video_review: "🎥 Video Review" };
  const typeIcons  = { prayer_request: "🙏", testimony: "✝️", encouragement: "💛", job_request: "📋", work_showcase: "🖼️", video_review: "🎥", welcome: "📌" };

  return (
    <div style={f.wrap}>

      {/* Story Viewer */}
      {activeStory && <StoryViewer industry={activeStory} onClose={() => setActiveStory(null)} />}

      {/* Compose Modal */}
      {showCompose && (
        <div style={f.composeOverlay} onClick={() => setShowCompose(false)}>
          <div style={f.composeSheet} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: C.text }}>Share with Your Community</div>
              <button onClick={() => setShowCompose(false)} style={{ background: C.greenBg, border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 14, cursor: "pointer", color: C.primary, fontWeight: 700 }}>✕</button>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 14, overflowX: "auto", scrollbarWidth: "none", paddingBottom: 2 }}>
              {Object.entries(typeLabels).map(([type, label]) => (
                <button key={type} style={f.filterChip(composeType === type)} onClick={() => setComposeType(type)}>{label}</button>
              ))}
            </div>
            <textarea
              style={{ ...f.inp, resize: "vertical", minHeight: 100, marginBottom: 12 }}
              placeholder={
                composeType === "prayer_request" ? "Share your prayer request — this is a safe place. The community is standing with you. 🙏" :
                composeType === "testimony"       ? "How has God moved in your life? Share your testimony and encourage someone today. ✝️" :
                composeType === "encouragement"   ? "Speak life into your community. Share a word, a scripture, or a word of encouragement. 💛" :
                composeType === "job_request"     ? "Describe the work you need done. Be as specific as you can..." :
                composeType === "work_showcase"   ? "Tell the community about this project. Give God the glory! 🙏" :
                "Share your honest experience with this vendor..."
              }
              value={composeText} onChange={e => setComposeText(e.target.value)}
            />
            {composeType === "job_request" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 5 }}>Category</div>
                    <select style={f.inp} value={composeCategory} onChange={e => setComposeCategory(e.target.value)}>
                      <option value="">Select...</option>
                      {categories.slice(1).map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 5 }}>Budget</div>
                    <input style={f.inp} placeholder="e.g. $100–$300" value={composeBudget} onChange={e => setComposeBudget(e.target.value)} />
                  </div>
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 5 }}>City</div>
                <input style={{ ...f.inp, marginBottom: 14 }} placeholder="e.g. Atlanta, GA" value={composeCity} onChange={e => setComposeCity(e.target.value)} />
              </>
            )}
            {(composeType === "work_showcase" || composeType === "video_review") && (
              <div style={{ border: `2px dashed ${C.border}`, borderRadius: 12, padding: "20px", textAlign: "center", marginBottom: 14, cursor: "pointer" }}>
                <div style={{ fontSize: 30, marginBottom: 6 }}>{composeType === "video_review" ? "🎥" : "📷"}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.muted }}>{composeType === "video_review" ? "Tap to upload video" : "Tap to upload photos"}</div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>Media upload coming soon</div>
              </div>
            )}
            <button onClick={submitPost} style={{ width: "100%", padding: "13px", background: composeText.trim() ? C.primary : "#d1d5db", color: "#fff", border: "none", borderRadius: 13, fontSize: 15, fontWeight: 700, cursor: composeText.trim() ? "pointer" : "not-allowed", fontFamily: "inherit" }}>
              {composeType === "prayer_request" ? "🙏 Submit Prayer Request" : composeType === "testimony" ? "✝️ Share Testimony" : composeType === "encouragement" ? "💛 Post Encouragement" : "Post to Community"}
            </button>
          </div>
        </div>
      )}

      {/* Stories Bar — by Industry/Trade */}
      <div style={f.storiesBar}>
        {/* New Post button — hidden for guests */}
        {!isGuest && (
          <div style={f.storyItem} onClick={() => setShowCompose(true)}>
            <div style={{ ...f.storyRing, background: C.gold }}>
              <div style={f.storyInner}>➕</div>
            </div>
            <div style={f.storyLabel}>New Post</div>
          </div>
        )}

        {/* One ring per industry, shows vendor count badge */}
        {INDUSTRY_STORIES.map(ind => {
          const count = vendors.filter(v => v.category === ind.id).length;
          if (count === 0) return null;
          return (
            <div key={ind.id} style={f.storyItem} onClick={() => setActiveStory(ind)}>
              <div style={{ position: "relative" }}>
                <div style={{ ...f.storyRing, background: `linear-gradient(135deg, ${ind.grad[0]}, ${ind.grad[1]})` }}>
                  <div style={f.storyInner}>{ind.icon}</div>
                </div>
                {/* Vendor count badge */}
                <div style={{ position: "absolute", top: -2, right: -2, width: 18, height: 18, borderRadius: "50%", background: C.gold, border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 800, color: "#fff" }}>{count}</div>
              </div>
              <div style={f.storyLabel}>{ind.label}</div>
            </div>
          );
        })}
      </div>

      {/* Compose Trigger Bar */}
      {isGuest ? (
        <div style={{ ...f.composeBar, background: "#faf5ff", borderTop: `1px solid #e9d5ff` }}>
          <div style={{ ...f.composeAvatar, background: "#ede9fe", fontSize: 16 }}>🔒</div>
          <div style={{ flex: 1, fontSize: 13, color: "#7c3aed", fontStyle: "italic" }}>Create an account to post prayers & testimonies</div>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#6d28d9", background: "#ede9fe", borderRadius: 100, padding: "5px 10px", whiteSpace: "nowrap" }}>Join →</span>
        </div>
      ) : (
        <div style={f.composeBar}>
          <div style={f.composeAvatar}>👤</div>
          <div style={f.composeTrigger} onClick={() => setShowCompose(true)}>
            Share a prayer, testimony, or encouragement...
          </div>
          <button onClick={() => setShowCompose(true)} style={{ background: C.primary, border: "none", color: "#fff", borderRadius: 10, padding: "8px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>Post</button>
        </div>
      )}

      {/* Filter Tabs */}
      <div style={f.filterBar}>
        {[["prayer_request", "🙏 Prayer"], ["testimony", "✝️ Testimony"], ["encouragement", "💛 Encourage"], ["job_request", "📋 Jobs"], ["work_showcase", "🖼️ Showcase"], ["video_review", "🎥 Reviews"]].map(([id, label]) => (
          <button key={id} style={f.filterChip(filterType === id)} onClick={() => setFilterType(id)}>{label}</button>
        ))}
      </div>

      {/* Feed Posts */}
      <div>
        {filtered.map(post => (
          <div key={post.id} style={f.card}>
            {/* Card Header */}
            <div style={f.cardHeader}>
              <div style={f.avatarCircle(post.avatarBg, post.avatarColor)}>{post.avatar}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
                  <span style={f.authorName}>{post.author}</span>
                  {post.verified && <span style={f.verifiedBadge}>✦ Verified</span>}
                </div>
                <div style={f.authorMeta}>
                  {post.church !== "Official" ? `⛪ ${post.church} · ` : ""}{post.time}
                </div>
              </div>
              <span style={f.typePill(post.type)}>{typeIcons[post.type]}</span>
            </div>

            {/* Post Text */}
            <div style={f.postText}>
              {post.text.split("\n").map((line, i) => line ? <span key={i}>{line}<br /></span> : <br key={i} />)}
            </div>

            {/* Job Request CTA */}
            {post.type === "job_request" && (
              <div style={f.jobCard}>
                <div style={f.jobTags}>
                  {post.category && <span style={f.jobTag}>{post.category}</span>}
                  {post.city && <span style={f.jobTag}>📍 {post.city}</span>}
                  {post.budget && <span style={f.jobTag}>💰 {post.budget}</span>}
                  {post.urgency && <span style={{ ...f.jobTag, background: "#fef3c7", color: "#92400e" }}>⏱ {post.urgency}</span>}
                </div>
                <button style={f.quoteBtn} onClick={() => onQuote && onQuote(post)}>Send Quote →</button>
              </div>
            )}

            {/* Work Showcase — Before/After */}
            {post.type === "work_showcase" && post.beforeColor && (
              <div style={f.mediaGrid}>
                <div style={{ ...f.mediaPanel(`linear-gradient(135deg, ${post.beforeColor}cc, ${post.beforeColor}66)`), position: "relative" }}>
                  <div style={f.mediaEmoji}>🏠</div>
                  <span style={f.mediaLabel}>{post.beforeLabel}</span>
                </div>
                <div style={{ ...f.mediaPanel(`linear-gradient(135deg, ${post.afterColor}cc, ${post.afterColor}88)`), position: "relative" }}>
                  <div style={f.mediaEmoji}>✨</div>
                  <span style={f.mediaLabel}>{post.afterLabel}</span>
                </div>
              </div>
            )}
            {post.type === "work_showcase" && (
              <button
                style={{ margin: "10px 16px 4px", width: "calc(100% - 32px)", padding: "11px", background: C.gold, color: "#fff", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", boxShadow: "0 3px 10px rgba(217,119,6,0.28)", display: "block" }}
                onClick={() => onQuote && onQuote(post)}
              >
                💬 Request a Quote
              </button>
            )}

            {/* Video Review */}
            {post.type === "video_review" && (
              <>
                <div style={f.videoThumb(post.videoThumbBg)}>
                  <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 30% 40%, rgba(109,40,217,0.35), transparent 60%)" }} />
                  <div style={f.playBtn}>▶</div>
                  <div style={f.videoMeta}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#fff", background: "rgba(0,0,0,0.5)", borderRadius: 6, padding: "3px 8px" }}>🎥 Video Review</span>
                    <span style={{ fontSize: 13, color: "#fbbf24" }}>{"★".repeat(post.rating)}</span>
                  </div>
                </div>
                <div style={f.starRow}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: C.muted }}>Reviewed:</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: C.primary }}>{post.vendor}</span>
                  <span style={{ fontSize: 12, color: "#d97706", marginLeft: "auto" }}>{"★".repeat(post.rating)}</span>
                </div>
              </>
            )}

            {/* Engagement Bar */}
            {(() => {
              const isFaith = ["prayer_request", "testimony", "encouragement", "welcome"].includes(post.type);
              const handleGuestEngage = () => {};
              return (
                <div style={f.engBar}>
                  <button style={f.engBtn(post.liked)} onClick={() => isGuest ? handleGuestEngage() : toggleLike(post.id)}>
                    {isFaith ? (post.liked ? "🙏" : "🤍") : (post.liked ? "❤️" : "🤍")}
                    {" "}{isFaith && post.liked ? "Amen" : post.likes}
                  </button>
                  <button style={f.engBtn(false)} onClick={isGuest ? handleGuestEngage : undefined}>💬 {post.comments}</button>
                  <button style={f.engBtn(false)} onClick={isGuest ? handleGuestEngage : undefined}>📤 Share</button>
                </div>
              );
            })()}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ChevroletApp() {
  const [userRole, setUserRole] = useState(null);
  const [userTier, setUserTier] = useState("guest");
  const [vendorTier, setVendorTier] = useState("starter");
  const [customerPhoto, setCustomerPhoto] = useState(null);
  const [showTierModal, setShowTierModal] = useState(false);
  const [showVendorTierModal, setShowVendorTierModal] = useState(false);
  const [showGuestRoleModal, setShowGuestRoleModal] = useState(false);
  const [guestDemoStatus, setGuestDemoStatus] = useState(null); // null | "active" | "pending"
  const [messageTarget, setMessageTarget] = useState(null);
  const [showCustomerLogin, setShowCustomerLogin] = useState(false);
  const [vendorInfo, setVendorInfo] = useState(null);
  const [activeTab, setActiveTab] = useState("board");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [selectedRequestJobId, setSelectedRequestJobId] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [mapVendor, setMapVendor] = useState(null);
  const [tradeCategory, setTradeCategory] = useState("");
  const [customTrade, setCustomTrade] = useState("");

  const [callTarget, setCallTarget] = useState(null);
  const [bids, setBids] = useState([]);
  const [allJobPostings, setAllJobPostings] = useState(SAMPLE_JOB_POSTINGS);
  const [declinedJobs, setDeclinedJobs] = useState([]);
  const [jobSchedules, setJobSchedules] = useState([]);
  const [scheduleModal, setScheduleModal] = useState(null);

  // New screens state
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState(SAMPLE_NOTIFICATIONS);
  const [reviews, setReviews] = useState([...SAMPLE_REVIEWS, ...SAMPLE_CUSTOMER_REVIEWS]);
  const [showReviewModal, setShowReviewModal] = useState(null);
  const [myJobsViewBid, setMyJobsViewBid] = useState(null);

  // ── Usage limits (customer-facing, in-memory per session) ──
  const todayKey = new Date().toDateString();
  const [usageLimits, setUsageLimits] = useState({ searchCount: 0, searchDay: todayKey, quotesToday: 0, quoteDay: todayKey });
  const [showQuoteChargeModal, setShowQuoteChargeModal] = useState(null); // post/vendor object pending charge confirm

  function trackSearch() {
    setUsageLimits(prev => {
      const reset = prev.searchDay !== todayKey;
      return { ...prev, searchCount: reset ? 1 : prev.searchCount + 1, searchDay: todayKey };
    });
  }

  function canSearch() {
    if (userTier === "premium") return true;
    const reset = usageLimits.searchDay !== todayKey;
    const count = reset ? 0 : usageLimits.searchCount;
    const limit = TIERS[userTier]?.limits?.searchesPerDay ?? Infinity;
    return count < limit;
  }

  function searchesLeft() {
    const reset = usageLimits.searchDay !== todayKey;
    const count = reset ? 0 : usageLimits.searchCount;
    const limit = TIERS[userTier]?.limits?.searchesPerDay ?? Infinity;
    return Math.max(0, limit - count);
  }

  function quoteIsFree() {
    if (userTier !== "basic") return true;
    const reset = usageLimits.quoteDay !== todayKey;
    const used = reset ? 0 : usageLimits.quotesToday;
    return used < 1;
  }

  function recordQuote() {
    setUsageLimits(prev => {
      const reset = prev.quoteDay !== todayKey;
      return { ...prev, quotesToday: reset ? 1 : prev.quotesToday + 1, quoteDay: todayKey };
    });
  }

  function markAllNotificationsRead() { setNotifications(prev => prev.map(n => ({ ...n, read: true }))); }
  function handleAddReview(review) { setReviews(prev => [...prev, { ...review, id: Date.now(), timestamp: Date.now() }]); }

  function handleBid(bid) {
    setBids(prev => {
      const existing = prev.filter(b => b.jobId === bid.jobId && b.vendorName === bid.vendorName);
      if (existing.length >= MAX_BIDS_PER_VENDOR) {
        alert(`You can only submit up to ${MAX_BIDS_PER_VENDOR} bids for the same job.`);
        return prev;
      }
      return [...prev, bid];
    });
  }
  function handleAcceptBid(bidId) { setBids(prev => prev.map(b => b.id === bidId ? { ...b, status: "accepted" } : b)); }
  function handleDeclineBid(bidId) { setBids(prev => prev.map(b => b.id === bidId ? { ...b, status: "declined" } : b)); }
  function handleDeclineJob(jobId) { setDeclinedJobs(prev => prev.includes(jobId) ? prev : [...prev, jobId]); }
  function handleSchedule(schedule) {
    setJobSchedules(prev => [
      ...prev.filter(s => s.jobId !== schedule.jobId),
      schedule,
    ]);
    const acceptedBid = bids.find(b => b.jobId === schedule.jobId && b.status === "accepted");
    if (acceptedBid) {
      const v = vendors.find(vn => vn.name === acceptedBid.vendorName) || { name: acceptedBid.vendorName, businessName: acceptedBid.vendorName };
      setShowReviewModal({ subject: v, jobId: schedule.jobId, type: "ctv" });
    }
  }
  function handlePostJob(job) { setAllJobPostings(prev => [...prev, job]); }

  const userPostedJobs = allJobPostings.filter(job => job.mine);
  const selectedRequestJob = userPostedJobs.find(job => job.id === selectedRequestJobId) || userPostedJobs[0] || null;

  const [joinForm, setJoinForm] = useState({
    fullName: "", phone: "", churchName: "",
    yearsAsMember: "1 year", pastorName: "",
    churchEmail: "", description: "",
  });
  const [submitStatus, setSubmitStatus] = useState(null); // null | "loading" | "success" | "error"

  function setField(field, value) {
    setJoinForm(prev => ({ ...prev, [field]: value }));
  }

  async function handleSubmit() {
    const trade = tradeCategory === "Other" ? customTrade.trim() : tradeCategory;
    if (!joinForm.fullName.trim())    return alert("Please enter your full name.");
    if (!trade)                        return alert("Please select or enter your service / trade.");
    if (!joinForm.churchName.trim())  return alert("Please enter your church name.");
    if (!joinForm.pastorName.trim())  return alert("Please enter your pastor's name.");
    if (!joinForm.churchEmail.trim()) return alert("Please enter the church or pastor's email.");

    setSubmitStatus("loading");
    try {
      await emailjs.send(
        EJS_SERVICE_ID,
        EJS_TEMPLATE_ID,
        {
          applicant_name: joinForm.fullName,
          applicant_phone: joinForm.phone,
          trade,
          church_name: joinForm.churchName,
          years_member: joinForm.yearsAsMember,
          pastor_name: joinForm.pastorName,
          church_email: joinForm.churchEmail,
          description: joinForm.description,
        },
        EJS_PUBLIC_KEY
      );
      setSubmitStatus("success");
    } catch {
      setSubmitStatus("error");
    }
  }

  function handleRoleSelect(role) {
    setUserRole(role);
    const isGuestRole = role === "guest" || role === "provider_guest";
    setUserTier(isGuestRole ? "guest" : "basic");
    if (isGuestRole) setGuestDemoStatus(prev => prev === null ? "active" : "pending");
    setActiveTab("board");
  }

  const headerSubtitle = {
    customer:       "Built from one need, designed for every need",
    provider:       "Built from one need, designed for every need",
    guest:          "Built from one need, designed for every need",
    provider_guest: "Built from one need, designed for every need",
  }[userRole] ?? "Find Trusted Providers";

  // My Jobs tab data
  const myJobs = allJobPostings.filter(j => j.mine);
  const myJobsOpen       = myJobs.filter(j => { const a = bids.find(b => b.jobId === j.id && b.status === "accepted"); const sc = jobSchedules.find(sch => sch.jobId === j.id); return !a && !sc; });
  const myJobsInProgress = myJobs.filter(j => { const a = bids.find(b => b.jobId === j.id && b.status === "accepted"); const sc = jobSchedules.find(sch => sch.jobId === j.id); return !!a && !sc; });
  const myJobsCompleted  = myJobs.filter(j => jobSchedules.find(sch => sch.jobId === j.id));
  const myJobsGroups = [{ label: "Open", jobs: myJobsOpen }, { label: "In Progress", jobs: myJobsInProgress }, { label: "Completed", jobs: myJobsCompleted }];

  if (showOnboarding) return <OnboardingScreen onComplete={() => setShowOnboarding(false)} />;

  if (showCustomerLogin) return (
    <CustomerLoginScreen
      onLogin={(name, isNew) => { setShowCustomerLogin(false); handleRoleSelect("customer"); if (isNew) setShowOnboarding(true); }}
      onBack={() => { setShowCustomerLogin(false); setUserRole(null); }}
    />
  );

  if (!userRole) return (
    <>
      <LandingScreen onSelect={(role) => {
        if (role === "customer") { setShowCustomerLogin(true); return; }
        if (role === "guest_choice") { setShowGuestRoleModal(true); return; }
        handleRoleSelect(role);
      }} />
      {showGuestRoleModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,5,30,0.82)", zIndex: 600, display: "flex", alignItems: "flex-end", justifyContent: "center", fontFamily: "system-ui, sans-serif" }} onClick={() => setShowGuestRoleModal(false)}>
          <div style={{ background: "#fff", borderRadius: "22px 22px 0 0", width: "100%", maxWidth: 430, padding: "28px 24px 44px" }} onClick={e => e.stopPropagation()}>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>👋</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#1e0a38" }}>Continue as Guest</div>
              <div style={{ fontSize: 13, color: "#78716c", marginTop: 6, lineHeight: 1.5 }}>How are you browsing today? You can always create an account later.</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <button
                onClick={() => { setShowGuestRoleModal(false); handleRoleSelect("guest"); setActiveTab("home"); }}
                style={{ width: "100%", padding: "16px", background: "#fffbeb", border: "2px solid #fde68a", borderRadius: 14, fontSize: 15, fontWeight: 700, color: "#92400e", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 14, textAlign: "left" }}
              >
                <span style={{ fontSize: 28 }}>🏠</span>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800 }}>Browse as Customer</div>
                  <div style={{ fontSize: 12, color: "#78716c", fontWeight: 400, marginTop: 2 }}>Find vendors, browse the feed, view listings</div>
                </div>
              </button>
              <button
                onClick={() => { setShowGuestRoleModal(false); handleRoleSelect("provider_guest"); }}
                style={{ width: "100%", padding: "16px", background: "#f5f3ff", border: "2px solid #ddd6fe", borderRadius: 14, fontSize: 15, fontWeight: 700, color: "#6d28d9", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 14, textAlign: "left" }}
              >
                <span style={{ fontSize: 28 }}>🛠️</span>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800 }}>Browse as Vendor</div>
                  <div style={{ fontSize: 12, color: "#78716c", fontWeight: 400, marginTop: 2 }}>Explore the job board, see vendor tiers & pricing</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );


  if (userRole === "provider") {
    if (!vendorInfo) return (
      <VendorLoginScreen
        onLogin={info => { setVendorInfo(info); setUserTier("verified"); }}
        onBack={() => setUserRole(null)}
      />
    );
    return (
      <>
        {showVendorTierModal && <VendorTierUpgradeModal currentTier={vendorTier} onSelect={setVendorTier} onClose={() => setShowVendorTierModal(false)} />}
        <VendorBackOffice
          vendor={vendorInfo}
          onBack={() => { setVendorInfo(null); setUserRole(null); }}
          bids={bids}
          allJobPostings={allJobPostings}
          onBid={handleBid}
          onAcceptBid={handleAcceptBid}
          onDeclineBid={handleDeclineBid}
          onDeclineJob={handleDeclineJob}
          onPostJob={handlePostJob}
          onMessage={v => setMessageTarget(v)}
          declinedJobs={declinedJobs}
          jobSchedules={jobSchedules}
          userTier={userTier}
          vendorTier={vendorTier}
          onUpgradeVendor={() => setShowVendorTierModal(true)}
          onUpgrade={() => setShowTierModal(true)}
          reviews={reviews}
          onAddReview={handleAddReview}
        />
      </>
    );
  }

  // Cap vendors per industry at MAX_VENDORS_PER_INDUSTRY, sorted by score descending
  const cappedVendors = categories.slice(1).flatMap(cat => {
    const inCat = vendors.filter(v => v.category === cat);
    return [...inCat]
      .sort((a, b) => computeScore(b, reviews) - computeScore(a, reviews))
      .slice(0, MAX_VENDORS_PER_INDUSTRY);
  });

  const filtered = cappedVendors.filter(v => {
    const catMatch = selectedCategory === "All" || v.category === selectedCategory;
    const searchMatch = v.name.toLowerCase().includes(searchText.toLowerCase()) ||
      v.category.toLowerCase().includes(searchText.toLowerCase());
    return catMatch && searchMatch;
  }).sort((a, b) => computeScore(b, reviews) - computeScore(a, reviews));

  const s = {
    app: {
      fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
      background: C.bg,
      height: "100svh",
      overflow: "hidden",
      width: "100%",
      maxWidth: 430,
      margin: "0 auto",
      boxSizing: "border-box",
      display: "flex",
      flexDirection: "column",
      position: "relative",
      boxShadow: "0 0 60px rgba(0,0,0,0.12)",
    },

    // ── Header ──
    header: {
      background: C.dark,
      padding: "18px 14px 16px",
      color: "#fff",
      display: "grid",
      gridTemplateColumns: "42px minmax(0, 1fr) auto",
      alignItems: "center",
      gap: 8,
      position: "relative",
      overflow: "hidden",
    },
    headerPattern: {
      position: "absolute",
      inset: 0,
      backgroundImage: "radial-gradient(circle at 80% 50%, rgba(109,40,217,0.4) 0%, transparent 60%)",
      pointerEvents: "none",
    },
    crossIcon: { fontSize: 24, position: "relative", zIndex: 1, lineHeight: 1 },
    headerText: { position: "relative", zIndex: 1, minWidth: 0, textAlign: "center" },
    headerCenter: {
      position: "relative",
      zIndex: 1,
      minWidth: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      textAlign: "center",
    },
    headerActions: {
      position: "relative",
      zIndex: 1,
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: 6,
      minWidth: 0,
    },
    appTitle: {
      fontSize: 24,
      fontWeight: 800,
      letterSpacing: "0.06em",
      margin: 0,
      color: C.gold,
      lineHeight: 1,
    },
    appSubtitle: {
      fontSize: 9.5,
      color: "rgba(255,255,255,0.6)",
      margin: "2px 0 0",
      fontWeight: 500,
      fontStyle: "italic",
      lineHeight: 1.35,
    },

    // ── Search ──
    searchWrap: {
      padding: "14px 16px 0",
      position: "relative",
    },
    searchIcon: {
      position: "absolute",
      left: 28,
      top: "50%",
      transform: "translateY(-20%)",
      fontSize: 15,
      color: C.muted,
      pointerEvents: "none",
    },
    searchInput: {
      width: "100%",
      padding: "12px 16px 12px 40px",
      fontSize: 15,
      border: `1.5px solid ${C.border}`,
      borderRadius: 14,
      background: C.surface,
      boxSizing: "border-box",
      fontFamily: "inherit",
      outline: "none",
      color: C.text,
      boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
      transition: "border-color 0.2s, box-shadow 0.2s",
    },

    // ── Section label ──
    sectionLabel: {
      fontSize: 11,
      fontWeight: 700,
      color: C.muted,
      letterSpacing: "0.1em",
      textTransform: "uppercase",
      padding: "18px 16px 8px",
    },

    // ── Category chips ──
    categoryScroll: {
      display: "flex",
      gap: 8,
      padding: "0 16px 14px",
      overflowX: "auto",
      scrollbarWidth: "none",
    },
    catChip: (active) => ({
      whiteSpace: "nowrap",
      padding: "8px 16px",
      borderRadius: 100,
      border: active ? "none" : `1.5px solid ${C.border}`,
      background: active ? C.primary : C.surface,
      color: active ? "#fff" : C.muted,
      fontSize: 13,
      fontFamily: "inherit",
      fontWeight: active ? 600 : 500,
      cursor: "pointer",
      transition: "all 0.18s",
      boxShadow: active ? "0 2px 8px rgba(109,40,217,0.25)" : "none",
    }),

    // ── Vendor card ──
    vendorCard: {
      background: C.surface,
      margin: "0 16px 12px",
      borderRadius: 18,
      padding: "16px",
      boxShadow: "0 2px 12px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)",
      cursor: "pointer",
      border: `1px solid ${C.border}`,
      transition: "transform 0.15s, box-shadow 0.15s",
    },
    vendorRow: { display: "flex", gap: 13, alignItems: "flex-start" },
    avatar: {
      width: 52,
      height: 52,
      borderRadius: 14,
      background: "linear-gradient(135deg, #e9d5ff 0%, #c4b5fd 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 24,
      flexShrink: 0,
      boxShadow: "inset 0 1px 2px rgba(255,255,255,0.6)",
    },
    vendorInfo: { flex: 1, minWidth: 0 },
    vendorName: {
      fontSize: 15,
      fontWeight: 700,
      color: C.text,
      margin: "0 0 5px",
      lineHeight: 1.2,
    },
    catBadge: (cat) => ({
      display: "inline-block",
      fontSize: 11,
      fontWeight: 600,
      color: (categoryColors[cat] || { color: C.primary }).color,
      background: (categoryColors[cat] || { bg: C.greenBg }).bg,
      borderRadius: 6,
      padding: "2px 8px",
      marginBottom: 5,
    }),
    churchBadge: {
      display: "flex",
      alignItems: "center",
      gap: 4,
      fontSize: 12,
      color: C.muted,
      fontWeight: 500,
    },
    verifiedPill: {
      display: "inline-flex",
      alignItems: "center",
      gap: 3,
      fontSize: 11,
      fontWeight: 700,
      color: C.green,
      background: C.greenBg,
      padding: "3px 8px",
      borderRadius: 100,
      flexShrink: 0,
    },
    ratingRow: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 12,
      paddingTop: 12,
      borderTop: `1px solid ${C.border}`,
    },
    stars: { fontSize: 13, color: "#f59e0b", letterSpacing: "0.5px" },
    ratingNum: { fontSize: 13, fontWeight: 700, color: C.text, marginLeft: 4 },
    reviewCount: { fontSize: 12, color: C.muted },
    distancePill: {
      fontSize: 12,
      fontWeight: 600,
      color: C.primary,
      background: C.greenBg,
      padding: "4px 10px",
      borderRadius: 100,
    },

    // ── Nav bar ──
    navBar: {
      display: "flex",
      background: C.surface,
      borderTop: `1px solid ${C.border}`,
      flexShrink: 0,
      zIndex: 100,
      boxShadow: "0 -4px 20px rgba(0,0,0,0.06)",
    },
    navBtn: (active) => ({
      flex: 1,
      padding: "12px 4px 10px",
      border: "none",
      background: "transparent",
      color: active ? C.primary : C.muted,
      fontSize: 10,
      fontFamily: "inherit",
      fontWeight: active ? 700 : 500,
      cursor: "pointer",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 3,
      letterSpacing: "0.04em",
      textTransform: "uppercase",
      transition: "color 0.15s",
      position: "relative",
    }),
    navDot: (active) => ({
      position: "absolute",
      top: 0,
      left: "50%",
      transform: "translateX(-50%)",
      width: 24,
      height: 3,
      borderRadius: 3,
      background: active ? C.primary : "transparent",
      transition: "background 0.2s",
    }),
    navIcon: { fontSize: 20 },
    content: { flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", paddingBottom: 16 },

    // ── Detail view ──
    detailHeader: {
      background: C.dark,
      padding: "20px",
      color: "#fff",
      display: "flex",
      alignItems: "center",
      gap: 14,
      position: "relative",
      overflow: "hidden",
    },
    backBtn: {
      background: "rgba(255,255,255,0.1)",
      border: "1px solid rgba(255,255,255,0.15)",
      color: "#fff",
      borderRadius: 10,
      padding: "8px 12px",
      fontSize: 17,
      cursor: "pointer",
      position: "relative",
      zIndex: 1,
      fontFamily: "inherit",
    },
    detailAvatar: {
      width: 58,
      height: 58,
      borderRadius: 16,
      background: "rgba(255,255,255,0.1)",
      border: "1px solid rgba(255,255,255,0.15)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 28,
      position: "relative",
      zIndex: 1,
    },
    detailBody: { padding: 16 },
    infoCard: {
      background: C.surface,
      borderRadius: 16,
      padding: "14px 16px",
      marginBottom: 12,
      border: `1px solid ${C.border}`,
      boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
    },
    infoRow: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "8px 0",
      borderBottom: `1px solid ${C.border}`,
    },
    infoRowLast: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "8px 0",
    },
    infoIcon: { fontSize: 18, width: 24, textAlign: "center", flexShrink: 0 },
    infoText: { fontSize: 15, color: C.text, lineHeight: 1.4 },
    callBtn: {
      width: "100%",
      padding: "15px",
      background: C.primary,
      color: "#fff",
      border: "none",
      borderRadius: 14,
      fontSize: 16,
      fontFamily: "inherit",
      fontWeight: 700,
      cursor: "pointer",
      letterSpacing: "0.02em",
      boxShadow: "0 4px 14px rgba(109,40,217,0.35)",
    },
    msgBtn: {
      width: "100%",
      padding: "15px",
      background: C.surface,
      color: C.primary,
      border: `1.5px solid ${C.primary}`,
      borderRadius: 14,
      fontSize: 16,
      fontFamily: "inherit",
      fontWeight: 700,
      cursor: "pointer",
      marginTop: 10,
    },

    // ── Map ──
    mapContainer: {
      position: "relative",
      margin: "0 16px 16px",
      borderRadius: 18,
      overflow: "hidden",
      border: `1px solid ${C.border}`,
      height: 280,
      background: "linear-gradient(160deg, #f0ebff 0%, #e9d5ff 100%)",
      boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
    },
    mapGrid: {
      position: "absolute",
      inset: 0,
      backgroundImage: "linear-gradient(rgba(109,40,217,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(109,40,217,0.07) 1px, transparent 1px)",
      backgroundSize: "36px 36px",
    },
    youDot: {
      position: "absolute",
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      width: 18,
      height: 18,
      background: C.primary,
      borderRadius: "50%",
      border: "3px solid #fff",
      boxShadow: "0 0 0 5px rgba(109,40,217,0.2), 0 2px 8px rgba(0,0,0,0.2)",
      zIndex: 10,
    },
    youLabel: {
      position: "absolute",
      top: "43%",
      left: "50%",
      transform: "translateX(-50%)",
      fontSize: 9,
      fontWeight: 800,
      color: C.primary,
      background: "#fff",
      padding: "1px 6px",
      borderRadius: 4,
      zIndex: 10,
      whiteSpace: "nowrap",
      letterSpacing: "0.05em",
      boxShadow: "0 1px 4px rgba(0,0,0,0.1)",
    },
    mapPin: (x, y, active) => ({
      position: "absolute",
      left: `${x}%`,
      top: `${y}%`,
      transform: `translate(-50%, -50%) scale(${active ? 1.3 : 1})`,
      fontSize: 22,
      cursor: "pointer",
      filter: active ? "drop-shadow(0 4px 8px rgba(0,0,0,0.4))" : "drop-shadow(0 2px 4px rgba(0,0,0,0.2))",
      transition: "all 0.2s",
      zIndex: 5,
    }),
    mapPopup: {
      position: "absolute",
      bottom: 10,
      left: 10,
      right: 10,
      background: "#fff",
      borderRadius: 14,
      padding: "12px 14px",
      boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
      zIndex: 20,
      display: "flex",
      alignItems: "center",
      gap: 12,
    },

    // ── Join form ──
    formSection: { padding: "16px" },
    formTitle: {
      fontSize: 22,
      fontWeight: 800,
      color: C.text,
      marginBottom: 4,
      letterSpacing: "-0.02em",
    },
    formSubtitle: { fontSize: 14, color: C.muted, marginBottom: 18, lineHeight: 1.5 },
    label: {
      fontSize: 13,
      fontWeight: 600,
      color: C.text,
      display: "block",
      marginBottom: 6,
      letterSpacing: "0.01em",
    },
    input: {
      width: "100%",
      padding: "12px 14px",
      fontSize: 15,
      border: `1.5px solid ${C.border}`,
      borderRadius: 12,
      boxSizing: "border-box",
      fontFamily: "inherit",
      marginBottom: 14,
      outline: "none",
      color: C.text,
      background: C.surface,
      transition: "border-color 0.2s",
    },
    select: {
      width: "100%",
      padding: "12px 14px",
      fontSize: 15,
      border: `1.5px solid ${C.border}`,
      borderRadius: 12,
      boxSizing: "border-box",
      fontFamily: "inherit",
      marginBottom: 14,
      background: C.surface,
      color: C.text,
      outline: "none",
    },
    submitBtn: {
      width: "100%",
      padding: "15px",
      background: C.primary,
      color: "#fff",
      border: "none",
      borderRadius: 14,
      fontSize: 16,
      fontFamily: "inherit",
      fontWeight: 700,
      cursor: "pointer",
      marginTop: 4,
      boxShadow: "0 4px 14px rgba(109,40,217,0.35)",
      letterSpacing: "0.01em",
    },
    requirementBox: {
      background: C.goldLight,
      border: `1px solid #fde68a`,
      borderRadius: 14,
      padding: "14px 16px",
      marginBottom: 18,
    },
    reqTitle: {
      fontSize: 13,
      fontWeight: 700,
      color: "#92400e",
      marginBottom: 8,
      letterSpacing: "0.02em",
    },
    reqItem: {
      fontSize: 13,
      color: "#78350f",
      display: "flex",
      alignItems: "center",
      gap: 8,
      marginBottom: 5,
      fontWeight: 500,
    },
  };

  const allMapPins = [
    { vendor: vendors[0], x: 62, y: 38 },
    { vendor: vendors[1], x: 72, y: 58 },
    { vendor: vendors[2], x: 35, y: 30 },
    { vendor: vendors[3], x: 55, y: 65 },
    { vendor: vendors[4], x: 40, y: 60 },
    { vendor: vendors[5], x: 28, y: 48 },
    { vendor: vendors[6], x: 68, y: 25 },
    { vendor: vendors[7], x: 22, y: 72 },
  ];
  const mapPinLimit = TIERS[userTier]?.limits?.mapPins ?? Infinity;
  const mapPins = userTier === "premium" ? allMapPins : allMapPins.slice(0, mapPinLimit);

  if (selectedVendor) {
    const v = selectedVendor;
    const upgrade = () => setShowTierModal(true);
    const vScore = computeScore(v, reviews);
    const vTier  = getScoreTier(vScore);
    return (
      <div style={s.app}>
        {messageTarget && <InAppMessageModal vendor={messageTarget} onClose={() => setMessageTarget(null)} />}
        {callTarget && <InAppCallModal vendor={callTarget} onClose={() => setCallTarget(null)} />}
        {showTierModal && <TierUpgradeModal currentTier={userTier} onSelect={setUserTier} onClose={() => setShowTierModal(false)} />}
        <div style={s.detailHeader}>
          <div style={s.headerPattern} />
          <button style={s.backBtn} onClick={() => { setSelectedVendor(null); setSelectedRequestJobId(null); }}>←</button>
          <div style={s.detailAvatar}>{v.avatar}</div>
          <div style={{ position: "relative", zIndex: 1, flex: 1 }}>
            <SecureText style={{ fontSize: 18, fontWeight: 800, color: "#fff", lineHeight: 1.2, display: "block" }}>{v.name}</SecureText>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 3, flexWrap: "wrap" }}>
              <span style={{ fontSize: 13, color: "rgba(255,255,255,0.55)", fontWeight: 500 }}>{v.category}</span>
              {vTier && (
                <span style={{ fontSize: 10, fontWeight: 700, color: vTier.color, background: vTier.bg, borderRadius: 100, padding: "2px 7px" }}>
                  {vTier.icon} {vTier.label}
                </span>
              )}
            </div>
          </div>
          <span onClick={upgrade} style={{ fontSize: 11, fontWeight: 700, color: TIERS[userTier].color, background: TIERS[userTier].bg, border: `1px solid ${TIERS[userTier].border}`, borderRadius: 100, padding: "4px 10px", cursor: "pointer", position: "relative", zIndex: 1, whiteSpace: "nowrap" }}>
            {TIERS[userTier].icon} {TIERS[userTier].label}
          </span>
        </div>
        <div style={s.detailBody}>

          {/* Cherylé Trust Score bar */}
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px 16px", marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase" }}>Cherylé Trust Score</div>
              <div style={{ fontSize: 20, fontWeight: 900, color: vTier ? vTier.color : C.primary }}>{vScore}<span style={{ fontSize: 12, fontWeight: 500, color: C.muted }}>/100</span></div>
            </div>
            <div style={{ height: 8, background: C.border, borderRadius: 100, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${vScore}%`, background: vTier ? `linear-gradient(90deg, ${vTier.border}, ${vTier.color})` : `linear-gradient(90deg, ${C.border}, ${C.primary})`, borderRadius: 100, transition: "width 0.6s ease" }} />
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
              {[["⭐", "Rating", v.rating + "/5"], ["📝", "Reviews", v.reviews], ["✝️", "Tenure", v.years + " yrs"], ["✦", "Verified", v.verified ? "Yes" : "No"]].map(([icon, label, val]) => (
                <div key={label} style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontSize: 14 }}>{icon}</div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{label}</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{val}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={s.infoCard}>
            <div style={s.infoRow}>
              <span style={s.infoIcon}>⭐</span>
              <span style={s.infoText}><b>{v.rating}</b> rating · {v.reviews} reviews</span>
            </div>
            <div style={s.infoRow}>
              <span style={s.infoIcon}>📍</span>
              <span style={s.infoText}><b>{v.distance} miles</b> from you</span>
            </div>
            <div style={s.infoRow}>
              <span style={s.infoIcon}>⛪</span>
              {can(userTier, "viewChurchInfo")
                ? <SecureText style={s.infoText}>{v.church}</SecureText>
                : <Locked label="Upgrade to see church info" onUpgrade={upgrade} />}
            </div>
            <div style={s.infoRowLast}>
              <span style={s.infoIcon}>📅</span>
              {can(userTier, "viewChurchInfo")
                ? <span style={s.infoText}>Member for <b>{v.years} years</b></span>
                : <Locked label="Basic required" onUpgrade={upgrade} />}
            </div>
          </div>

          <div style={s.infoCard}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>About</div>
            <SecureText style={{ fontSize: 15, color: C.text, lineHeight: 1.65, display: "block" }}>{v.about}</SecureText>
          </div>

          <div style={{ background: C.greenBg, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 14px", marginBottom: 14, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 18 }}>🔒</span>
            <span style={{ fontSize: 12, color: C.primary, fontWeight: 600, lineHeight: 1.5 }}>
              Personal contact info is never shared. All communication stays within Cherylé.
            </span>
          </div>

          <div style={{ ...s.verifiedPill, marginBottom: 16, fontSize: 13, padding: "6px 14px" }}>
            ✓ Verified Christian Vendor
          </div>

          <div style={{ ...s.infoCard, marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>Request a Quote</div>
            {selectedRequestJob ? (
              <>
                {userPostedJobs.length > 1 && (
                  <select
                    value={selectedRequestJob?.id || ""}
                    onChange={e => setSelectedRequestJobId(e.target.value)}
                    style={{ width: "100%", borderRadius: 12, border: `1px solid ${C.border}`, padding: "10px 12px", fontSize: 14, marginBottom: 12, fontFamily: "inherit", color: C.text }}
                  >
                    {userPostedJobs.map(job => (
                      <option key={job.id} value={job.id}>{job.title}</option>
                    ))}
                  </select>
                )}
                <div style={s.infoRow}>
                  <span style={s.infoIcon}>📝</span>
                  <span style={s.infoText}><b>{selectedRequestJob.title}</b></span>
                </div>
                <div style={s.infoRowLast}>
                  <span style={s.infoIcon}>📌</span>
                  <span style={s.infoText}>{selectedRequestJob.description}</span>
                </div>
                <button
                  style={{ ...s.callBtn, marginTop: 12 }}
                  onClick={() => setMessageTarget({
                    ...v,
                    initialMessage: `Hi ${v.name}, I’d like to request a quote for: ${selectedRequestJob.title}. ${selectedRequestJob.description}`
                  })}
                >
                  📩 Request Quote
                </button>
              </>
            ) : (
              <div style={s.infoText}>
                No active job selected. Post a job in the Job Board so you can request a quote from this vendor.
              </div>
            )}
          </div>

          {can(userTier, "inAppCall")
            ? <button style={s.callBtn} onClick={() => setCallTarget(v)}>📞 Call via Cherylé</button>
            : <button style={{ ...s.callBtn, background: "#ede9fe", color: "#6d28d9", boxShadow: "none" }} onClick={upgrade}>🔒 In-App Call — Verified Required</button>
          }

          {can(userTier, "sendMessage")
            ? <button style={s.msgBtn} onClick={() => setMessageTarget(v)}>💬 Send Message via Cherylé</button>
            : <button style={{ ...s.msgBtn, color: C.muted, borderColor: C.border }} onClick={upgrade}>🔒 Messaging — Basic Required</button>
          }

          {can(userTier, "leaveReview") && (
            <button onClick={() => setShowReviewModal(v)} style={{ ...s.msgBtn, color: "#d97706", borderColor: "#fcd34d", marginTop: 8 }}>⭐ Leave a Review</button>
          )}

          <div style={{ textAlign: "center", fontSize: 11, color: C.muted, marginTop: 14 }}>
            🔒 All communications are private and secured within Cherylé
          </div>
        </div>

        {/* Reviews Section */}
        {(() => {
          // Only show ctv (customer→vendor) reviews. Legacy (jobId: null) always display.
          // New reviews only display once the vendor has also submitted a vtc review for the same jobId.
          const vendorReviews = reviews.filter(r => {
            if (r.vendorId !== v.id || r.type !== "ctv") return false;
            if (r.jobId === null) return true;
            return reviews.some(x => x.jobId === r.jobId && x.type === "vtc");
          });
          if (vendorReviews.length === 0) return null;
          const avgRating = (vendorReviews.reduce((sum, r) => sum + r.rating, 0) / vendorReviews.length).toFixed(1);
          return (
            <div style={{ padding: "0 16px 20px" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 12 }}>
                Reviews · ⭐ {avgRating} ({vendorReviews.length})
              </div>
              {vendorReviews.map(r => (
                <div key={r.id} style={{ background: "#fff", borderRadius: 12, padding: "14px", border: `1px solid ${C.border}`, marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{r.author}</span>
                    <div>
                      {"★".repeat(r.rating).split("").map((star, i) => <span key={i} style={{ color: "#d97706", fontSize: 13 }}>★</span>)}
                    </div>
                  </div>
                  {r.text && <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.6, margin: 0 }}>{r.text}</p>}
                  <div style={{ fontSize: 11, color: "#a8a29e", marginTop: 6 }}>{r.date}</div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>
    );
  }

  const unreadNotifCount = notifications.filter(n => !n.read).length;

  return (
    <div style={s.app}>
      {showTierModal && <TierUpgradeModal currentTier={userTier} onSelect={setUserTier} onClose={() => setShowTierModal(false)} />}
      {messageTarget && <InAppMessageModal vendor={messageTarget} onClose={() => setMessageTarget(null)} />}
      {showNotifications && <NotificationsPanel notifications={notifications} onMarkAllRead={markAllNotificationsRead} onClose={() => setShowNotifications(false)} />}
      {showReviewModal && <LeaveReviewModal subject={showReviewModal.subject || showReviewModal} jobId={showReviewModal.jobId} type={showReviewModal.type || "ctv"} onSubmit={handleAddReview} onClose={() => setShowReviewModal(null)} />}
      {myJobsViewBid && <BidListModal job={myJobsViewBid} bids={bids} schedules={jobSchedules} onAccept={handleAcceptBid} onDecline={handleDeclineBid} onMessage={v => setMessageTarget(v)} onRequestSchedule={() => {}} onClose={() => setMyJobsViewBid(null)} />}

      {/* Quote charge confirmation modal for Basic members */}
      {showQuoteChargeModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,5,30,0.75)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => setShowQuoteChargeModal(null)}>
          <div style={{ background: "#fff", borderRadius: 20, padding: "28px 24px", maxWidth: 340, margin: "0 20px", textAlign: "center" }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 44, marginBottom: 12 }}>💳</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: C.text, marginBottom: 8 }}>Additional Quote</div>
            <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, marginBottom: 20 }}>
              You've used your 1 free quote today. Sending this quote to <b style={{ color: C.text }}>{showQuoteChargeModal.author || showQuoteChargeModal.name}</b> will cost <b style={{ color: C.gold }}>${EXTRA_QUOTE_COST.toFixed(2)}</b>.
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowQuoteChargeModal(null)} style={{ flex: 1, padding: "12px", background: "#f5f5f4", border: "none", borderRadius: 12, fontSize: 14, fontWeight: 700, color: C.muted, cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
              <button onClick={() => { recordQuote(); setMessageTarget({ name: showQuoteChargeModal.author || showQuoteChargeModal.name }); setShowQuoteChargeModal(null); }} style={{ flex: 1, padding: "12px", background: C.gold, border: "none", borderRadius: 12, fontSize: 14, fontWeight: 700, color: "#fff", cursor: "pointer", fontFamily: "inherit" }}>Pay ${EXTRA_QUOTE_COST.toFixed(2)} & Send</button>
            </div>
            <div style={{ marginTop: 14, fontSize: 11, color: C.muted }}>Upgrade to Verified Church to get 5 quotes/month included.</div>
            <button onClick={() => { setShowQuoteChargeModal(null); setShowTierModal(true); }} style={{ marginTop: 8, background: "none", border: "none", color: C.primary, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>View upgrade options →</button>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={s.header}>
        <div style={s.headerPattern} />
        <button
          onClick={() => setUserRole(null)}
          style={{ width: 34, height: 34, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", color: "#fff", borderRadius: 10, padding: 0, fontSize: 16, cursor: "pointer", position: "relative", zIndex: 1, fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center" }}
        >←</button>
        <div style={{ ...s.headerCenter, flexDirection: "column", gap: 2 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={s.crossIcon}>✝️</span>
            <div style={s.appTitle}>Cherylé</div>
          </div>
          <div style={s.appSubtitle}>{headerSubtitle}</div>
        </div>
        <div style={s.headerActions}>
          <button onClick={() => setShowNotifications(true)} style={{ width: 34, height: 34, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, padding: 0, fontSize: 16, cursor: "pointer", position: "relative", zIndex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
            🔔
            {unreadNotifCount > 0 && <span style={{ position: "absolute", top: -4, right: -4, background: "#d97706", color: "#fff", borderRadius: "50%", width: 16, height: 16, fontSize: 9, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{unreadNotifCount}</span>}
          </button>
          <span
            onClick={() => setShowTierModal(true)}
            style={{ maxWidth: 92, overflow: "hidden", textOverflow: "ellipsis", fontSize: 10, fontWeight: 700, color: TIERS[userTier].color, background: TIERS[userTier].bg, border: `1px solid ${TIERS[userTier].border}`, borderRadius: 100, padding: "5px 9px", cursor: "pointer", position: "relative", zIndex: 1, whiteSpace: "nowrap", flexShrink: 1 }}
            title={TIERS[userTier].label}
          >
            {TIERS[userTier].icon} {TIERS[userTier].label}
          </span>
        </div>
      </div>

      <div style={s.content}>

        {/* HOME TAB */}
        {activeTab === "home" && (
          <>
            <div style={s.searchWrap}>
              <span style={s.searchIcon}>🔍</span>
              <input
                style={{ ...s.searchInput, opacity: !canSearch() ? 0.5 : 1 }}
                placeholder={!canSearch() ? `Search limit reached (${TIERS[userTier]?.limits?.searchesPerDay ?? 3}/day) — upgrade for more` : "Search vendors, services..."}
                value={searchText}
                readOnly={!canSearch()}
                onChange={e => {
                  if (!canSearch()) { setShowTierModal(true); return; }
                  setSearchText(e.target.value);
                  if (e.target.value.length === 1) trackSearch();
                }}
              />
              {userTier === "basic" && canSearch() && (
                <span style={{ fontSize: 10, fontWeight: 700, color: C.gold, whiteSpace: "nowrap", paddingRight: 10 }}>{searchesLeft()} left</span>
              )}
            </div>

            <div style={s.sectionLabel}>Browse by Category</div>
            <div style={s.categoryScroll}>
              {categories.map(c => (
                <button key={c} style={s.catChip(selectedCategory === c)} onClick={() => setSelectedCategory(c)}>
                  {c}
                </button>
              ))}
            </div>

            <div style={s.sectionLabel}>{filtered.length} Vendors Near You</div>

            {filtered.map((v, idx) => {
              const score = computeScore(v, reviews);
              const tier  = getScoreTier(score);
              return (
                <div key={v.id} style={s.vendorCard} onClick={() => { setSelectedVendor(v); setSelectedRequestJobId(userPostedJobs[0]?.id || null); }}>
                  {/* Rank badge for top 3 */}
                  {idx < 3 && selectedCategory !== "All" && (
                    <div style={{ position: "absolute", top: 10, left: 10, width: 22, height: 22, borderRadius: "50%", background: idx === 0 ? "#d97706" : idx === 1 ? "#78716c" : "#92400e", color: "#fff", fontSize: 11, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {idx + 1}
                    </div>
                  )}
                  <div style={s.vendorRow}>
                    <div style={s.avatar}>{v.avatar}</div>
                    <div style={s.vendorInfo}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <p style={{ ...s.vendorName, margin: 0 }}>{v.name}</p>
                        {tier && (
                          <span style={{ fontSize: 10, fontWeight: 700, color: tier.color, background: tier.bg, border: `1px solid ${tier.border}`, borderRadius: 100, padding: "2px 7px", whiteSpace: "nowrap" }}>
                            {tier.icon} {tier.label}
                          </span>
                        )}
                      </div>
                      <span style={s.catBadge(v.category)}>{v.category}</span>
                      <div style={s.churchBadge}>
                        <span>⛪</span>
                        <span>{v.church} · {v.years}yr member</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                      {(() => {
                        const vb = VERIFICATION_BADGES[v.verificationBadge] || VERIFICATION_BADGES.platform_verified;
                        return (
                          <span style={{ fontSize: 10, fontWeight: 700, color: vb.color, background: vb.bg, border: `1px solid ${vb.border}`, borderRadius: 100, padding: "2px 8px", whiteSpace: "nowrap" }}>
                            {vb.icon} {vb.label}
                          </span>
                        );
                      })()}
                      <div style={{ fontSize: 11, fontWeight: 700, color: C.primary, background: C.greenBg, borderRadius: 8, padding: "2px 7px", whiteSpace: "nowrap" }}>
                        Score: {score}
                      </div>
                    </div>
                  </div>
                  <div style={s.ratingRow}>
                    <div style={{ display: "flex", alignItems: "center" }}>
                      <span style={s.stars}>★★★★★</span>
                      <span style={s.ratingNum}>{v.rating}</span>
                      <span style={s.reviewCount}> ({v.reviews} reviews)</span>
                    </div>
                    <span style={s.distancePill}>📍 {v.distance} mi</span>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* MAP TAB */}
        {activeTab === "map" && !can(userTier, "viewMap") && (
          <div style={{ padding: "60px 24px", textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🗺️</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: C.text, marginBottom: 8 }}>Map View Locked</div>
            <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, marginBottom: 24 }}>
              Create a free Basic account to see providers on the map near you.
            </div>
            <button onClick={() => setShowTierModal(true)} style={{ background: C.primary, color: "#fff", border: "none", borderRadius: 13, padding: "13px 28px", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              View Membership Tiers
            </button>
          </div>
        )}
        {activeTab === "map" && can(userTier, "viewMap") && (
          <>
            <div style={s.sectionLabel}>Vendors Near You</div>
            <div style={s.mapContainer}>
              <div style={s.mapGrid} />
              <div style={s.youDot} />
              <div style={s.youLabel}>YOU</div>
              {mapPins.map(({ vendor: v, x, y }) => (
                <div
                  key={v.id}
                  style={s.mapPin(x, y, mapVendor?.id === v.id)}
                  onClick={() => setMapVendor(mapVendor?.id === v.id ? null : v)}
                  title={v.name}
                >
                  {v.avatar}
                </div>
              ))}
              {/* Blurred locked pins for non-premium */}
              {userTier !== "premium" && allMapPins.slice(mapPinLimit).map(({ x, y }, i) => (
                <div key={`locked-${i}`} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, transform: "translate(-50%,-50%)", width: 36, height: 36, borderRadius: "50%", background: "rgba(109,40,217,0.18)", border: "2px dashed #c4b5fd", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, filter: "blur(1px)", cursor: "pointer" }} onClick={() => setShowTierModal(true)}>🔒</div>
              ))}
              {userTier !== "premium" && allMapPins.length > mapPinLimit && (
                <div style={{ position: "absolute", bottom: 10, left: "50%", transform: "translateX(-50%)", background: "rgba(109,40,217,0.88)", color: "#fff", borderRadius: 20, padding: "6px 14px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap", cursor: "pointer" }} onClick={() => setShowTierModal(true)}>
                  🔒 {allMapPins.length - mapPinLimit} more vendors hidden — upgrade to see all
                </div>
              )}
              {mapVendor && (
                <div style={s.mapPopup} onClick={() => { setSelectedVendor(mapVendor); setSelectedRequestJobId(userPostedJobs[0]?.id || null); }}>
                  <div style={{ fontSize: 26 }}>{mapVendor.avatar}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{mapVendor.name}</div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{mapVendor.category} · ⭐ {mapVendor.rating}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: C.primary, marginTop: 2 }}>📍 {mapVendor.distance} mi away</div>
                  </div>
                  <div style={{ fontSize: 18, color: C.muted }}>›</div>
                </div>
              )}
            </div>

            <div style={s.sectionLabel}>Closest to You</div>
            {[...vendors].sort((a, b) => a.distance - b.distance).slice(0, 4).map(v => (
              <div
                key={v.id}
                style={{ ...s.vendorCard, display: "flex", alignItems: "center", gap: 12, padding: "12px 16px" }}
                onClick={() => { setSelectedVendor(v); setSelectedRequestJobId(userPostedJobs[0]?.id || null); }}
              >
                <div style={{ ...s.avatar, width: 42, height: 42, fontSize: 20 }}>{v.avatar}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{v.name}</div>
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{v.category}</div>
                </div>
                <span style={s.distancePill}>📍 {v.distance} mi</span>
              </div>
            ))}
          </>
        )}

        {/* COMMUNITY FEED TAB */}
        {activeTab === "board" && (
          <CommunityFeed
            isVendor={false}
            userTier={userTier}
            onQuote={(post) => {
              if (quoteIsFree()) { recordQuote(); setMessageTarget({ name: post.author }); }
              else { setShowQuoteChargeModal(post); }
            }}
          />
        )}

        {/* JOIN TAB */}
        {activeTab === "join" && (
          <div style={s.formSection}>
            <div style={s.formTitle}>✝️ Become a Vendor</div>
            <div style={s.formSubtitle}>Join our community of trusted Christian service providers.</div>

            {submitStatus === "success" ? (
              <div style={{ textAlign: "center", padding: "40px 20px" }}>
                <div style={{ fontSize: 52, marginBottom: 14 }}>✅</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: C.text, marginBottom: 8 }}>Application Sent!</div>
                <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.6 }}>
                  A verification email has been sent to <b>{joinForm.churchEmail}</b>.<br />
                  We'll follow up within 2–3 business days.
                </div>
                <button
                  style={{ ...s.submitBtn, marginTop: 28, width: "auto", padding: "12px 28px" }}
                  onClick={() => { setSubmitStatus(null); setJoinForm({ fullName: "", phone: "", churchName: "", yearsAsMember: "1 year", pastorName: "", churchEmail: "", description: "" }); setTradeCategory(""); setCustomTrade(""); }}
                >
                  Submit Another
                </button>
              </div>
            ) : (
              <>
                <div style={s.requirementBox}>
                  <div style={s.reqTitle}>📋 Requirements to Join</div>
                  <div style={s.reqItem}><span>✝️</span> Must be a practicing Christian</div>
                  <div style={s.reqItem}><span>⛪</span> Active member of a church</div>
                  <div style={s.reqItem}><span>📅</span> Member for at least 1 year</div>
                  <div style={s.reqItem}><span>👤</span> Pastor or church reference required</div>
                </div>

                <label style={s.label}>Your Full Name</label>
                <input style={s.input} placeholder="First and last name" value={joinForm.fullName} onChange={e => setField("fullName", e.target.value)} />

                <label style={s.label}>Phone Number</label>
                <input style={s.input} placeholder="(   )   -    " type="tel" value={joinForm.phone} onChange={e => setField("phone", e.target.value)} />

                <label style={s.label}>Your Service / Trade</label>
                <select style={s.select} value={tradeCategory} onChange={e => { setTradeCategory(e.target.value); setCustomTrade(""); }}>
                  <option value="">Select a trade...</option>
                  {categories.slice(1).map(c => <option key={c} value={c}>{c}</option>)}
                  <option value="Other">Other</option>
                </select>
                {tradeCategory === "Other" && (
                  <input
                    style={{ ...s.input, marginTop: -8 }}
                    placeholder="Describe your service or trade..."
                    value={customTrade}
                    onChange={e => setCustomTrade(e.target.value)}
                  />
                )}

                <label style={s.label}>Your Church Name</label>
                <input style={s.input} placeholder="e.g. Grace Community Church" value={joinForm.churchName} onChange={e => setField("churchName", e.target.value)} />

                <label style={s.label}>Years as Church Member</label>
                <select style={s.select} value={joinForm.yearsAsMember} onChange={e => setField("yearsAsMember", e.target.value)}>
                  <option>1 year</option>
                  <option>2 years</option>
                  <option>3 years</option>
                  <option>4 years</option>
                  <option>5+ years</option>
                </select>

                <label style={s.label}>Pastor's Name (for verification)</label>
                <input style={s.input} placeholder="Your pastor's name" value={joinForm.pastorName} onChange={e => setField("pastorName", e.target.value)} />

                <label style={s.label}>Church or Pastor's Email</label>
                <input style={s.input} placeholder="pastor@church.org" type="email" value={joinForm.churchEmail} onChange={e => setField("churchEmail", e.target.value)} />

                <label style={s.label}>Brief Description of Your Services</label>
                <textarea style={{ ...s.input, height: 90, resize: "none" }} placeholder="Tell clients what you offer..." value={joinForm.description} onChange={e => setField("description", e.target.value)} />

                {submitStatus === "error" && (
                  <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "10px 14px", marginBottom: 12, fontSize: 13, color: "#b91c1c" }}>
                    ⚠️ Failed to send. Check your EmailJS config or try again.
                  </div>
                )}

                <button style={{ ...s.submitBtn, opacity: submitStatus === "loading" ? 0.7 : 1 }} onClick={handleSubmit} disabled={submitStatus === "loading"}>
                  {submitStatus === "loading" ? "Sending..." : "Submit Application ✝️"}
                </button>

                <div style={{ textAlign: "center", fontSize: 12, color: C.muted, marginTop: 14, lineHeight: 1.5 }}>
                  A verification email will be sent to the church on your behalf.
                </div>
              </>
            )}
          </div>
        )}

        {/* MY JOBS TAB */}
        {activeTab === "myjobs" && (
          <>
            <div style={{ padding: "16px 16px 4px", fontSize: 18, fontWeight: 800, color: C.text }}>My Jobs</div>
            <div style={{ padding: "0 16px 14px", fontSize: 13, color: C.muted }}>Jobs you've posted and their current status.</div>
            {myJobs.length === 0 && (
              <div style={{ textAlign: "center", padding: "48px 24px" }}>
                <div style={{ fontSize: 48, marginBottom: 14 }}>📋</div>
                <div style={{ fontSize: 17, fontWeight: 800, color: C.text, marginBottom: 8 }}>No Jobs Posted Yet</div>
                <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, marginBottom: 24 }}>Head to the Job Board to post your first job and receive quotes from verified vendors.</div>
                <button onClick={() => setActiveTab("board")} style={{ padding: "12px 24px", background: C.primary, color: "#fff", border: "none", borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Go to Job Board →</button>
              </div>
            )}
            {myJobsGroups.map(group => group.jobs.length === 0 ? null : (
              <div key={group.label}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase", padding: "8px 16px 6px" }}>{group.label} ({group.jobs.length})</div>
                {group.jobs.map(job => {
                  const jobBidCount = bids.filter(b => b.jobId === job.id).length;
                  const accepted = bids.find(b => b.jobId === job.id && b.status === "accepted");
                  return (
                    <div key={job.id} style={{ background: "#fff", margin: "0 16px 10px", borderRadius: 14, padding: "14px 16px", border: `1px solid ${accepted ? "#bbf7d0" : C.border}`, boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 4 }}>{job.title}</div>
                      <div style={{ fontSize: 12, color: C.muted, marginBottom: 10 }}>
                        {job.category}{job.city ? ` · 📍 ${job.city}` : ""}{job.budget ? ` · 💰 ${job.budget}` : ""}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: accepted ? "#166534" : C.primary, background: accepted ? "#dcfce7" : C.greenBg, borderRadius: 100, padding: "3px 10px" }}>
                          {accepted ? "✓ Quote Accepted" : group.label}
                        </span>
                        <button onClick={() => setMyJobsViewBid(job)} style={{ fontSize: 13, fontWeight: 700, color: jobBidCount > 0 ? C.primary : C.muted, background: "none", border: `1.5px solid ${C.border}`, borderRadius: 10, padding: "6px 14px", cursor: "pointer", fontFamily: "inherit" }}>
                          {jobBidCount > 0 ? `${jobBidCount} Quote${jobBidCount > 1 ? "s" : ""} →` : "Awaiting Quotes"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </>
        )}

        {/* ACCOUNT TAB — GUEST / VENDOR GUEST */}
        {activeTab === "account" && (userRole === "guest" || userRole === "provider_guest") && (() => {
          const isVendorGuest = userRole === "provider_guest";
          const demoIncludes = isVendorGuest
            ? [
                ["📋", "Browse the Job Board", "See all open job requests posted by customers (read-only)"],
                ["🏠", "View Vendor Listings", "Explore how verified vendors are presented on the platform"],
                ["🙏", "Faith Feed", "Prayers, testimonies & encouragement from the community"],
                ["⭐", "Ratings & Reviews", "See how vendor reputation and trust scores work"],
              ]
            : [
                ["🏠", "Browse Vendor Listings", "View profiles, ratings & trust scores"],
                ["📋", "View Job Board", "See all open job requests (read-only)"],
                ["🙏", "Faith Feed", "Prayers, testimonies & encouragement from the community"],
                ["⭐", "Ratings & Reviews", "See vendor reputation and client feedback"],
              ];
          const lockedFeatures = isVendorGuest
            ? [
                ["📌", "Bid on & Accept Jobs"],
                ["💬", "Message Customers"],
                ["📄", "Upload Credentials & Documents"],
                ["⛪", "Church Verification Badge"],
                ["⭐", "Collect Customer Reviews"],
                ["📊", "Vendor Dashboard & Analytics"],
              ]
            : [
                ["🗺️", "Interactive Vendor Map"],
                ["📋", "Post Jobs & Receive Quotes"],
                ["💬", "Message Vendors Directly"],
                ["⛪", "Church Verification Details"],
                ["⭐", "Leave Reviews"],
                ["📞", "In-App Calls"],
              ];
          return (
            <div style={{ padding: "0 0 80px" }}>
              {/* Header */}
              <div style={{ background: "#1e0a38", padding: "36px 24px 32px", textAlign: "center", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle at 50% 0%, rgba(109,40,217,0.55) 0%, transparent 70%)", pointerEvents: "none" }} />
                <div style={{ position: "relative", zIndex: 1 }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>{isVendorGuest ? "🛠️" : "✝️"}</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#fff", letterSpacing: "-0.3px" }}>
                    {isVendorGuest ? "Vendor Demo" : "Cherylé Demo"}
                  </div>
                  <div style={{ fontSize: 13, color: "rgba(255,255,255,0.65)", marginTop: 6, lineHeight: 1.5, fontStyle: "italic" }}>Built from one need, designed for every need</div>
                  {guestDemoStatus === "active" && (
                    <div style={{ marginTop: 16, display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(16,185,129,0.2)", border: "1px solid rgba(16,185,129,0.5)", borderRadius: 100, padding: "6px 16px", fontSize: 12, color: "#6ee7b7", fontWeight: 700 }}>
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
                      Demo Access Active
                    </div>
                  )}
                  {guestDemoStatus === "pending" && (
                    <div style={{ marginTop: 16, display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(251,191,36,0.2)", border: "1px solid rgba(251,191,36,0.4)", borderRadius: 100, padding: "6px 16px", fontSize: 12, color: "#fde68a", fontWeight: 700 }}>
                      <span style={{ fontSize: 14 }}>⏳</span>
                      Full Access — Pending Approval
                    </div>
                  )}
                </div>
              </div>

              {/* Demo includes */}
              <div style={{ margin: "20px 16px 0", background: "#fff", border: "1.5px solid #d1fae5", borderRadius: 16, overflow: "hidden" }}>
                <div style={{ background: "linear-gradient(135deg, #ecfdf5, #d1fae5)", padding: "14px 16px", borderBottom: "1px solid #d1fae5" }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#065f46" }}>✓ What's Included in Your Demo</div>
                  <div style={{ fontSize: 11, color: "#047857", marginTop: 3 }}>You can explore all of this right now — no account needed</div>
                </div>
                <div style={{ padding: "4px 0" }}>
                  {demoIncludes.map(([icon, title, desc]) => (
                    <div key={title} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderBottom: "1px solid #f0fdf4" }}>
                      <span style={{ fontSize: 20, flexShrink: 0 }}>{icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#1e0a38" }}>{title}</div>
                        <div style={{ fontSize: 11, color: "#78716c", marginTop: 1 }}>{desc}</div>
                      </div>
                      <span style={{ fontSize: 13, color: "#10b981", fontWeight: 700 }}>✓</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Locked features */}
              <div style={{ margin: "12px 16px 0", background: "#fff", border: "1.5px solid #e9d5ff", borderRadius: 16, overflow: "hidden" }}>
                <div style={{ background: "linear-gradient(135deg, #f5f3ff, #ede9fe)", padding: "14px 16px", borderBottom: "1px solid #e9d5ff" }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#6d28d9" }}>🔒 Requires {isVendorGuest ? "a Vendor Account" : "a Free Account"}</div>
                </div>
                <div style={{ padding: "4px 0" }}>
                  {lockedFeatures.map(([icon, title]) => (
                    <div key={title} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 16px", borderBottom: "1px solid #f3f4f6" }}>
                      <span style={{ fontSize: 18, flexShrink: 0 }}>{icon}</span>
                      <div style={{ fontSize: 13, color: "#78716c", flex: 1 }}>{title}</div>
                      <span style={{ fontSize: 16, color: "#d1d5db" }}>🔒</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Request full access */}
              {guestDemoStatus === "active" && (
                <div style={{ margin: "16px 16px 0", background: "#fef3c7", border: "1.5px solid #fcd34d", borderRadius: 14, padding: "16px" }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#92400e", marginBottom: 4 }}>Want extended or repeat access?</div>
                  <div style={{ fontSize: 12, color: "#78350f", lineHeight: 1.5, marginBottom: 12 }}>Submit a request and our team will reach out. First-time demo is always free.</div>
                  <button
                    onClick={() => setGuestDemoStatus("pending")}
                    style={{ width: "100%", padding: "12px", background: "#d97706", color: "#fff", border: "none", borderRadius: 11, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                  >
                    Request Full Demo Access →
                  </button>
                </div>
              )}

              {guestDemoStatus === "pending" && (
                <div style={{ margin: "16px 16px 0", background: "#fffbeb", border: "1.5px solid #fde68a", borderRadius: 14, padding: "16px", textAlign: "center" }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>⏳</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: "#92400e", marginBottom: 4 }}>Request Submitted</div>
                  <div style={{ fontSize: 12, color: "#78350f", lineHeight: 1.55 }}>Our team will review your request and follow up within 1–2 business days. Thank you for your interest in Cherylé!</div>
                </div>
              )}

              {/* Primary CTAs */}
              <div style={{ padding: "20px 16px 0", display: "flex", flexDirection: "column", gap: 10 }}>
                {isVendorGuest ? (
                  <>
                    <button
                      onClick={() => { setUserRole("provider"); setGuestDemoStatus(null); }}
                      style={{ width: "100%", padding: "16px", background: "linear-gradient(135deg, #b45309, #d97706)", color: "#fff", border: "none", borderRadius: 14, fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", boxShadow: "0 4px 14px rgba(180,83,9,0.35)" }}
                    >
                      🛠️ Apply as a Vendor →
                    </button>
                    <button
                      onClick={() => { setUserRole(null); setGuestDemoStatus(null); setShowCustomerLogin(true); }}
                      style={{ width: "100%", padding: "15px", background: "#fff", color: "#6d28d9", border: "2px solid #ddd6fe", borderRadius: 14, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                    >
                      Create a Customer Account Instead →
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => { setUserRole(null); setGuestDemoStatus(null); setShowCustomerLogin(true); }}
                      style={{ width: "100%", padding: "16px", background: "linear-gradient(135deg, #6d28d9, #7c3aed)", color: "#fff", border: "none", borderRadius: 14, fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", boxShadow: "0 4px 14px rgba(109,40,217,0.35)" }}
                    >
                      ✝️ Create a Free Account
                    </button>
                    <button
                      onClick={() => { setUserRole(null); setGuestDemoStatus(null); setShowCustomerLogin(true); }}
                      style={{ width: "100%", padding: "15px", background: "#fff", color: "#6d28d9", border: "2px solid #ddd6fe", borderRadius: 14, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                    >
                      Sign In to My Account →
                    </button>
                  </>
                )}
              </div>

              <div style={{ textAlign: "center", marginTop: 16 }}>
                <button
                  onClick={() => setActiveTab("home")}
                  style={{ background: "none", border: "none", fontSize: 12, color: "#a8a29e", cursor: "pointer", fontFamily: "inherit", textDecoration: "underline" }}
                >
                  Continue browsing as guest
                </button>
              </div>
            </div>
          );
        })()}

        {activeTab === "account" && userRole !== "guest" && userRole !== "provider_guest" && (
          <div style={{ padding: "0 0 24px" }}>
            {/* Profile card */}
            <div style={{ background: "#1e0a38", padding: "28px 20px 24px", textAlign: "center", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle at 50% 0%, rgba(109,40,217,0.5) 0%, transparent 70%)", pointerEvents: "none" }} />
              <div style={{ position: "relative", width: 72, height: 72, margin: "0 auto 12px", zIndex: 1 }}>
                <div
                  onClick={() => document.getElementById("customer-photo-input").click()}
                  style={{ width: 72, height: 72, borderRadius: 20, background: "linear-gradient(135deg, #e9d5ff, #c4b5fd)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, overflow: "hidden", cursor: "pointer", position: "relative" }}
                >
                  {customerPhoto
                    ? <img src={customerPhoto} alt="Profile" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : "👤"}
                  <div style={{ position: "absolute", bottom: 0, right: 0, background: "#6d28d9", borderRadius: "0 0 8px 0", padding: "2px 5px", fontSize: 11, lineHeight: 1 }}>📷</div>
                </div>
                <input
                  id="customer-photo-input"
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={e => {
                    const file = e.target.files[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = ev => setCustomerPhoto(ev.target.result);
                    reader.readAsDataURL(file);
                    e.target.value = "";
                  }}
                />
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", position: "relative", zIndex: 1 }}>My Account</div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", marginTop: 4, position: "relative", zIndex: 1 }}>Customer Portal</div>
            </div>

            {/* Customer Trust Score */}
            {(() => {
              const customerName = "Sarah M."; // demo customer name
              const myReviews    = reviews.filter(r => r.type === "vtc" && r.customerName === customerName);
              const score        = computeCustomerScore(customerName, reviews);
              const tier         = getCustomerScoreTier(score);
              const mediaIcons   = { text: "✍️", photo: "📷", video: "🎥" };
              const circumference = 2 * Math.PI * 44;
              const offset        = circumference - (score / 100) * circumference;
              return (
                <div style={{ margin: "16px 16px 0", background: "#fff", border: `1.5px solid ${tier.border}`, borderRadius: 16, overflow: "hidden" }}>
                  <div style={{ background: tier.bg, padding: "16px 16px 12px", borderBottom: `1px solid ${tier.border}` }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: tier.color, marginBottom: 2 }}>{tier.icon} Your Client Trust Score</div>
                    <div style={{ fontSize: 11, color: tier.color, opacity: 0.8 }}>Based on vendor reviews — every review type impacts your score</div>
                  </div>
                  <div style={{ padding: "16px", display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{ position: "relative", width: 88, height: 88, flexShrink: 0 }}>
                      <svg width="88" height="88" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="44" fill="none" stroke="#e7e5e4" strokeWidth="10" />
                        <circle cx="50" cy="50" r="44" fill="none" stroke={tier.color} strokeWidth="10"
                          strokeDasharray={circumference} strokeDashoffset={offset}
                          strokeLinecap="round" transform="rotate(-90 50 50)" style={{ transition: "stroke-dashoffset 1s ease" }} />
                      </svg>
                      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                        <span style={{ fontSize: 22, fontWeight: 900, color: tier.color, lineHeight: 1 }}>{score}</span>
                        <span style={{ fontSize: 9, fontWeight: 700, color: tier.color, opacity: 0.7, marginTop: 1 }}>/ 100</span>
                      </div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 15, fontWeight: 800, color: tier.color, marginBottom: 4 }}>{tier.label}</div>
                      <div style={{ fontSize: 11, color: "#78716c", lineHeight: 1.6 }}>
                        <div>📝 Text reviews boost score <b>1x</b></div>
                        <div>📷 Photo reviews boost score <b>1.5x</b></div>
                        <div>🎥 Video reviews boost score <b>2x</b></div>
                      </div>
                    </div>
                  </div>
                  {myReviews.length > 0 && (
                    <div style={{ borderTop: `1px solid ${tier.border}`, padding: "12px 16px 16px" }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#78716c", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.04em" }}>Reviews from Vendors ({myReviews.length})</div>
                      {myReviews.map(r => (
                        <div key={r.id} style={{ background: "#fafaf8", borderRadius: 10, padding: "11px 13px", marginBottom: 8, border: "1px solid #f0ede8" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                            <span style={{ fontSize: 16 }}>{mediaIcons[r.mediaType] || "✍️"}</span>
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#1e0a38", flex: 1 }}>{r.author}</span>
                            <span style={{ fontSize: 12, color: "#d97706" }}>{"★".repeat(r.rating)}</span>
                          </div>
                          {r.text && <div style={{ fontSize: 12, color: "#57534e", lineHeight: 1.5 }}>{r.text}</div>}
                          <div style={{ fontSize: 10, color: "#a8a29e", marginTop: 5 }}>{r.date} · {r.mediaType} review</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {myReviews.length === 0 && (
                    <div style={{ padding: "12px 16px 16px", fontSize: 12, color: "#78716c", textAlign: "center" }}>No vendor reviews yet. Complete jobs to build your score.</div>
                  )}
                </div>
              );
            })()}

            {/* Membership */}
            <div style={{ margin: "16px 16px 0", background: TIERS[userTier].bg, border: `1.5px solid ${TIERS[userTier].border}`, borderRadius: 14, padding: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: TIERS[userTier].color }}>{TIERS[userTier].icon} {TIERS[userTier].label}</div>
                <div style={{ fontSize: 12, color: C.muted }}>{TIERS[userTier].price}</div>
              </div>
              <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.6, marginBottom: 12 }}>
                {TIERS[userTier].perks.filter(p => !p.startsWith("~")).slice(0, 3).map(p => <div key={p}>✓ {p}</div>)}
              </div>
              {userTier !== "premium" && (
                <button onClick={() => setShowTierModal(true)} style={{ width: "100%", padding: "11px", background: C.primary, color: "#fff", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  View Upgrade Options →
                </button>
              )}
            </div>

            {/* Notification Preferences */}
            <div style={{ margin: "12px 16px 0", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
              <div style={{ padding: "14px 16px", fontSize: 13, fontWeight: 700, color: C.text, borderBottom: `1px solid ${C.border}` }}>Notifications</div>
              {[["New quotes on my jobs", true], ["Job status updates", true], ["New messages", true], ["Community announcements", false]].map(([label, on]) => (
                <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "13px 16px", borderBottom: `1px solid ${C.border}` }}>
                  <span style={{ fontSize: 13, color: C.text }}>{label}</span>
                  <div style={{ width: 40, height: 22, borderRadius: 11, background: on ? C.primary : "#d1d5db", position: "relative", cursor: "pointer" }}>
                    <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#fff", position: "absolute", top: 2, left: on ? 20 : 2, transition: "left 0.2s" }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Become a Vendor */}
            <div style={{ margin: "12px 16px 0", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
              <div style={{ padding: "14px 16px", fontSize: 13, fontWeight: 700, color: C.text, borderBottom: `1px solid ${C.border}` }}>Services</div>
              <button onClick={() => setActiveTab("join")} style={{ width: "100%", padding: "14px 16px", background: "none", border: "none", display: "flex", alignItems: "center", gap: 12, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                <span style={{ fontSize: 24 }}>✝️</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>Become a Vendor</div>
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>Apply to offer services in your community</div>
                </div>
                <span style={{ color: C.muted, fontSize: 16 }}>›</span>
              </button>
            </div>

            {/* About / Legal */}
            <div style={{ margin: "12px 16px 0", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
              <div style={{ padding: "14px 16px", fontSize: 13, fontWeight: 700, color: C.text, borderBottom: `1px solid ${C.border}` }}>About</div>
              {[["Privacy Policy", "🔒"], ["Terms of Service", "📄"], ["Community Guidelines", "✝️"], ["Help & Support", "💬"]].map(([label, icon]) => (
                <div key={label} style={{ padding: "13px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                  <span>{icon}</span>
                  <span style={{ fontSize: 13, color: C.text, flex: 1 }}>{label}</span>
                  <span style={{ color: C.muted }}>›</span>
                </div>
              ))}
            </div>

            {/* Logout */}
            <button onClick={() => { setUserRole(null); setUserTier("guest"); }} style={{ margin: "16px 16px 0", width: "calc(100% - 32px)", padding: "14px", background: "#fff", border: "1.5px solid #fecaca", borderRadius: 13, fontSize: 15, fontWeight: 700, color: "#b91c1c", cursor: "pointer", fontFamily: "inherit" }}>
              Sign Out
            </button>
          </div>
        )}
      </div>

      {/* Bottom Nav */}
      <div style={s.navBar}>
        {[
          { id: "home",    icon: "🏠", label: "Home" },
          { id: "map",     icon: "🗺️", label: "Map" },
          { id: "board",   icon: "📰", label: "Feed" },
          { id: "myjobs",  icon: "📋", label: "My Jobs" },
          { id: "account", icon: "👤", label: "Account" },
        ].map(tab => (
          <button key={tab.id} style={s.navBtn(activeTab === tab.id)} onClick={() => setActiveTab(tab.id)}>
            <div style={s.navDot(activeTab === tab.id)} />
            <span style={s.navIcon}>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
