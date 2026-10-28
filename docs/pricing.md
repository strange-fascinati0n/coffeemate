# Pricing basis

All prices are **VAT-inclusive Philippine pesos** (12% VAT), modelled on The Coffee Bean & Tea Leaf Philippines (CBTL PH), regular size. They are stored in code as integer centavos in `src/features/builder/catalog.ts` and `pricing-config.ts`.

- **list**: in-store price from public CBTL PH price lists.
- **est**: no in-store price was found, so it is the delivery-app price ÷ 1.25 (delivery-app prices run about 25–40% above in-store).
- One search of coffeebean.com.ph (Oct 28, 2026) found no in-store prices for the "est" items, so no estimate was changed. The site lists the drinks but publishes prices only for limited-time promotions.

## Presets

| Category        | Preset                      | Price (₱) | Source |
| --------------- | --------------------------- | --------- | ------ |
| Coffee          | Espresso                    | 115       | list   |
| Coffee          | Americano                   | 135       | list   |
| Coffee          | Cappuccino                  | 138       | list   |
| Coffee          | Cafe Latte                  | 153       | list   |
| Coffee          | Vanilla Latte               | 166       | list   |
| Coffee          | Mocha Latte                 | 168       | list   |
| Coffee          | Caramel Macchiato           | 171       | list   |
| Decaf           | Decaf Americano             | 135       | est    |
| Decaf           | Decaf Latte                 | 153       | est    |
| Decaf           | Decaf Mocha Latte           | 168       | est    |
| Tea             | English Breakfast Tea       | 168       | est    |
| Tea             | Jasmine Green Tea           | 168       | est    |
| Tea             | Matcha Latte                | 196       | est    |
| Tea             | Chai Tea Latte              | 196       | est    |
| Non-Caffeinated | Lemon Chamomile Tea         | 168       | est    |
| Non-Caffeinated | Moroccan Mint Herbal Tea    | 168       | est    |
| Non-Caffeinated | Double Chocolate Latte      | 173       | list   |
| Non-Caffeinated | White Chocolate Dream Latte | 172       | list   |
| Cold Drinks     | Cold Brew                   | 160       | est    |
| Cold Drinks     | Cold Brew Latte             | 168       | list   |
| Cold Drinks     | Iced Americano              | 148       | est    |
| Cold Drinks     | Iced Cafe Latte             | 160       | est    |
| Cold Drinks     | Iced Caramel Macchiato      | 196       | list   |
| Cold Drinks     | Iced Mocha Latte            | 188       | est    |
| Cold Drinks     | Iced Chocolate              | 188       | est    |
| Cold Drinks     | Iced Matcha Latte           | 180       | est    |
| Cold Drinks     | Ice Blended Mocha           | 176       | est    |
| Cold Drinks     | Ice Blended Caramel         | 216       | est    |
| Cold Drinks     | Iced Spanish Latte          | 216       | est    |

Each preset's price covers exactly its default recipe. Changes from the default are priced with the add-on rates below.

## Add-on rates (estimates)

CBTL does not publish add-on prices, so these rates are documented estimates. Each rate applies in both directions: adding charges, reducing credits. The drink never costs less than 60% of its preset price.

| Ingredient                                     | Rate               |
| ---------------------------------------------- | ------------------ |
| Water                                          | ₱0/ml              |
| Espresso (regular and decaf)                   | ₱1.50/ml           |
| Brewed coffee / cold brew concentrate          | ₱1.00/ml           |
| Tea concentrate (black, green, chai, herbal)   | ₱0.60/ml           |
| Matcha base                                    | ₱2.50/ml           |
| Chocolate base                                 | ₱1.00/ml           |
| Whole milk                                     | ₱0.15/ml           |
| Soy milk                                       | ₱0.30/ml           |
| Coconut milk                                   | ₱0.35/ml           |
| Oat milk                                       | ₱0.40/ml           |
| Almond milk                                    | ₱0.40/ml           |
| Condensed milk                                 | ₱0.25/ml           |
| Vanilla, Hazelnut, Caramel, Brown Sugar syrups | ₱2.00/ml           |
| Pumpkin Spice syrup (seasonal)                 | ₱2.50/ml           |
| Cold Foam                                      | ₱1.00/g            |
| Espresso Foam                                  | ₱1.20/g            |
| Pumpkin Cream Foam (unlockable)                | ₱1.50/g            |
| Cinnamon, Nutmeg                               | ₱2.00/dash         |
| Cocoa Dust                                     | ₱3.00/dash         |
| Caramel Drizzle                                | ₱0.80/g            |
| Whipped Cream                                  | ₱0.90/g            |
| Boba Pearls                                    | ₱0.30/g + ₱20 flat |
| Chocolate Chips                                | ₱1.00/g + ₱10 flat |
| Maple Drizzle (unlockable)                     | ₱1.00/g + ₱10 flat |

## Worked example

Cafe Latte (₱153, default: 60 ml espresso, 60 ml water, 150 ml whole milk). Swapping the whole milk for 150 ml of oat milk: 153 − 150 × 0.15 + 150 × 0.40 = 153 + 37.50 = ₱190.50, which rounds to **₱191.00**. VAT inside: vatable ₱170.54, VAT ₱20.46.

## Not included

Senior Citizen and PWD discounts (20% plus VAT exemption) are out of scope for the MVP.
