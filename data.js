/* Janani Plushie Store — Catalog, Promo Codes, Delivery Stages & Seed Orders */

window.JANANI_DATA = {
  CURRENCY_SYMBOL: "RM ",
  FREE_SHIPPING_THRESHOLD: 250,
  STANDARD_SHIPPING_FEE: 8,
  EXPRESS_SHIPPING_FEE: 18,
  TAX_RATE: 0.06,

  PROMO_CODES: {
    CUDDLE10: { percent: 10, label: "10% off your cozy haul" },
    JANANI15: { percent: 15, label: "15% off welcome treat" },
    FREESHIP: { freeShipping: true, label: "Free Standard Cozy Post MY" }
  },

  SIZES: [
    { id: "mini", label: 'Mini (7")', delta: -20 },
    { id: "classic", label: 'Classic (12")', delta: 0 },
    { id: "jumbo", label: 'Jumbo (18")', delta: 50 }
  ],

  CATEGORIES: [
    { id: "all", label: "All Plushies" },
    { id: "bears", label: "Bears & Pups" },
    { id: "pals", label: "Bunnies & Friends" },
    { id: "woodland", label: "Coastal & Cozy" },
    { id: "sleepy", label: "Sleepy Time" }
  ],

  PRODUCTS: [
    {
      id: "butterscotch-teddy",
      name: "Butterscotch Teddy",
      category: "bears",
      price: 119,
      rating: 4.9,
      reviews: 184,
      badge: "Bestseller",
      badgeType: "accent",
      image: "images/teddy-bear.jpg",
      shortDesc: "Cream sherpa bear wearing a tiny hand-knitted terracotta scarf.",
      fullDesc:
        "Our signature heirloom bear. Butterscotch is stitched from cloud-thick sherpa fleece with softly weighted paws for comforting shelf sits and bedtime hugs alike.",
      specs: ["OEKO-TEX Certified", "Ages 0+", "Machine Wash Cold", "Weighted Bean Bottom"]
    },
    {
      id: "peony-lop-bunny",
      name: "Peony Lop Bunny",
      category: "pals",
      price: 109,
      rating: 4.9,
      reviews: 142,
      badge: "Fan Favorite",
      badgeType: "default",
      image: "images/bunny.jpg",
      shortDesc: "Blush pink lop-eared bunny with ultra-floppy velour ears.",
      fullDesc:
        "Silky-soft from nose to cotton tail, Peony features long floppy ears crafted for gentle holding and an embroidered smile that lasts through years of adventures.",
      specs: ["Recycled Cloud Fill", "Ages 0+", "Embroidered Face", "Hypoallergenic"]
    },
    {
      id: "yuzu-shiba-pup",
      name: "Yuzu Shiba Pup",
      category: "bears",
      price: 129,
      rating: 4.9,
      reviews: 211,
      badge: "Top Rated",
      badgeType: "accent",
      image: "images/shiba-pup.jpg",
      shortDesc: "Toasted-caramel shiba inu with a curled tail and blue bandana.",
      fullDesc:
        "Faithfully fluffy with expressive cream eyebrows, a snug curled tail, and a removable knitted sky-blue bandana. Always ready for couch movie nights.",
      specs: ["Plush High-Pile Fur", "Ages 0+", "Removable Bandana", "Weighted Paws"]
    },
    {
      id: "lullaby-cloud-sheep",
      name: "Lullaby Cloud Sheep",
      category: "sleepy",
      price: 135,
      rating: 5.0,
      reviews: 73,
      badge: "Sleepy Edit",
      badgeType: "sage",
      image: "images/sleepy-sheep.jpg",
      shortDesc: "Bouclé wool sleepy sheep accented with crescent moon stitching.",
      fullDesc:
        "Designed for calm wind-down rituals. Lullaby pairs tactile curly bouclé fleece with pastel lavender accents and a softly embroidered crescent moon.",
      specs: ["Curly Bouclé Fleece", "Ages 0+", "Soothing Texture", "Cotton Dust Bag"]
    },
    {
      id: "pebble-sea-otter",
      name: "Pebble Sea Otter",
      category: "woodland",
      price: 125,
      rating: 4.9,
      reviews: 129,
      badge: "New Drop",
      badgeType: "sage",
      image: "images/sea-otter.jpg",
      shortDesc: "Warm-brown velour otter cradling a tiny stitched pearl shell.",
      fullDesc:
        "Inspired by sleepy coastal coves, Pebble holds a soft felt pearl shell close to its tummy and features ultra-dense velvety fur made for endless petting.",
      specs: ["Dense Velour Plush", "Ages 0+", "Sewn-in Shell", "Gift Ready"]
    },
    {
      id: "maple-red-panda",
      name: "Maple Red Panda",
      category: "sleepy",
      price: 132,
      rating: 4.8,
      reviews: 88,
      badge: "Limited",
      badgeType: "default",
      image: "images/red-panda.jpg",
      shortDesc: "Cinnamon-orange red panda with a generously fluffy striped tail.",
      fullDesc:
        "Autumn warmth in plushie form. Maple sports sweet cream eyebrow tufts, softly rounded ears, and a plush striped tail that doubles as a mini wrist pillow.",
      specs: ["Ultra-Fluffy Pile", "Ages 0+", "Hand-Finished Tail", "OEKO-TEX Certified"]
    }
  ],

  DELIVERY_STAGES: [
    {
      key: "placed",
      label: "Order Placed",
      short: "Confirmed",
      desc: "Payment authorized and plushie adoption ticket sent to our KL studio.",
      location: "Janani Online Studio (MY)"
    },
    {
      key: "packed",
      label: "Packed with Care",
      short: "Packing",
      desc: "Brushed, inspected, tucked inside a cotton dust bag & gift-wrapped.",
      location: "Bangsar Atelier, Kuala Lumpur"
    },
    {
      key: "shipped",
      label: "In Transit",
      short: "In Transit",
      desc: "Scanned at the Shah Alam sorting hub and heading toward your city.",
      location: "Shah Alam Regional Hub, Selangor"
    },
    {
      key: "out_for_delivery",
      label: "Out for Delivery",
      short: "Near You",
      desc: "Loaded onto your neighborhood courier van for doorstep drop-off today.",
      location: "Local Courier Depot"
    },
    {
      key: "delivered",
      label: "Delivered",
      short: "Delivered",
      desc: "Left safely at your front porch. Time to unwrap your new friend!",
      location: "Customer Doorstep"
    }
  ],

  SEED_ORDERS: [
    {
      orderId: "JPS-84921",
      trackingNumber: "JN-MY-2026-4812",
      placedAt: "2026-12-29T10:15:00Z",
      eta: "Jan 2, 2027",
      stageIndex: 2,
      carrier: "Janani Express Courier MY",
      shippingMethod: "Express Priority",
      customer: {
        name: "Janani Nair",
        email: "janani@example.com.my",
        phone: "+60 12-345 6789",
        address: "No. 18, Jalan Telawi 3, Bangsar",
        city: "Kuala Lumpur",
        postal: "59100"
      },
      payment: {
        brand: "Visa",
        last4: "4242",
        holder: "JANANI NAIR",
        authCode: "AUTH-7F3K9"
      },
      items: [
        {
          productId: "butterscotch-teddy",
          name: "Butterscotch Teddy",
          image: "images/teddy-bear.jpg",
          sizeLabel: 'Classic (12")',
          price: 119,
          qty: 1,
          giftWrap: true,
          giftNote: "Warmest hugs for your new home!"
        },
        {
          productId: "yuzu-shiba-pup",
          name: "Yuzu Shiba Pup",
          image: "images/shiba-pup.jpg",
          sizeLabel: 'Mini (7")',
          price: 109,
          qty: 1,
          giftWrap: false,
          giftNote: ""
        }
      ],
      subtotal: 228,
      discount: 22.8,
      promoCode: "CUDDLE10",
      shipping: 18,
      tax: 12.31,
      total: 235.51,
      stageTimestamps: [
        "Dec 29, 2026 • 10:15 AM",
        "Dec 29, 2026 • 4:40 PM",
        "Dec 30, 2026 • 8:22 AM",
        "",
        ""
      ]
    },
    {
      orderId: "JPS-81204",
      trackingNumber: "JN-MY-2026-3095",
      placedAt: "2026-12-20T14:05:00Z",
      eta: "Delivered Dec 24",
      stageIndex: 4,
      carrier: "Standard Cozy Post MY",
      shippingMethod: "Standard Tracked",
      customer: {
        name: "Nur Aisyah",
        email: "aisyah@example.com.my",
        phone: "+60 17-882 4103",
        address: "24, Lorong Bayan Lepas 5",
        city: "Penang",
        postal: "11900"
      },
      payment: {
        brand: "Mastercard",
        last4: "5454",
        holder: "NUR AISYAH",
        authCode: "AUTH-2C8M4"
      },
      items: [
        {
          productId: "lullaby-cloud-sheep",
          name: "Lullaby Cloud Sheep",
          image: "images/sleepy-sheep.jpg",
          sizeLabel: 'Jumbo (18")',
          price: 185,
          qty: 1,
          giftWrap: true,
          giftNote: "Sweet dreams always!"
        }
      ],
      subtotal: 185,
      discount: 0,
      promoCode: "",
      shipping: 8,
      tax: 11.1,
      total: 204.1,
      stageTimestamps: [
        "Dec 20, 2026 • 2:05 PM",
        "Dec 21, 2026 • 11:10 AM",
        "Dec 22, 2026 • 6:30 AM",
        "Dec 24, 2026 • 9:02 AM",
        "Dec 24, 2026 • 1:48 PM"
      ]
    }
  ]
};
