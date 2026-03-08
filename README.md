# Offline Inventory Management Web App

A simple **offline inventory management system** built using **HTML, CSS, and JavaScript**.
All data is stored in **LocalStorage**, so the application works without any internet connection or server.

This project is designed for managing **companies and their products**, calculating product prices automatically, and maintaining product records with backup support.

---

# Features

## Dashboard

* Simple navigation dashboard
* Shows basic statistics:

  * Total Companies
  * Total Products
  * Last Product Added

## Company Management

* Add new companies
* Store company details:

  * Company Name
  * Mobile Number
  * Address (optional)
  * Notes (optional)
* Edit company information
* Delete companies
* Company profile page showing all related products

## Product Management

* Add new products
* Fields included:

  * Date
  * Company
  * Product Name
  * Box / Carton Price
  * Pieces per Box
  * Price Per Piece (auto calculated)

### Additional Product Features

* Edit product information
* Delete product records
* Automatic **Created Date**
* Automatic **Last Edited Date**

## Smart Search

* Global search bar
* Search by:

  * Company name
  * Product name

## Searchable Company Dropdown

While adding a product, the company dropdown supports searching to quickly find a company.

## Backup and Restore

* Backup all stored data as a **JSON file**
* Restore data from backup file
* Helps protect against browser data loss

## Fully Offline

* No internet connection required
* No server required
* Works directly by opening `index.html`

---

# Technologies Used

* HTML
* CSS
* JavaScript
* LocalStorage (Browser Storage)

No frameworks or external libraries are required.

---

# Project Structure

product-inventory

index.html
add-company.html
add-product.html
products.html
company-profile.html

css/
style.css

js/
app.js

---

# How to Use

1. Download or clone the repository

2. Open the project folder

3. Double-click **index.html**
   or open it in your browser.

The application will run instantly.

---

# Data Storage

All data is stored inside **Browser LocalStorage**.

Data includes:

* Companies
* Products
* Product history

Because LocalStorage can be cleared by the browser, it is recommended to use the **Backup feature regularly**.

---

# Backup Recommendation

Use the **Backup Data** button periodically to export your data as a JSON file.

This allows you to restore your inventory if browser data is lost.

---

# Future Improvements

Possible future upgrades:

* CSV / Excel export
* Product categories
* Stock quantity tracking
* Advanced filtering
* Dark mode
* Print reports
* PWA (installable web app)

---

# License

This project is open-source and free to use.
