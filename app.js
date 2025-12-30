// 1. IMPORT FIREBASE SDKS
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, query, onSnapshot, updateDoc, doc, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// 2. YOUR FIREBASE CONFIGURATION
const firebaseConfig = {
  apiKey: "AIzaSyBdD68fTMV80xpCOfmIzodGF74dS33Xe5c",
  authDomain: "campus-xerox-system.firebaseapp.com",
  projectId: "campus-xerox-system",
  storageBucket: "campus-xerox-system.firebasestorage.app",
  messagingSenderId: "84568319866",
  appId: "1:84568319866:web:82156a3f73d164feae18c3"
};

// 3. INITIALIZE SERVICES
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Your LATEST Google Apps Script Web App URL
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxeuH0ApPuETFH-dcPWuIzE4pTxrGbDwvIDYok5o3Bgipxz8WJbtLVn8pEFf-CA7qLHCA/exec";

// --- NAVIGATION ---
if (document.getElementById('studentLogin')) {
    document.getElementById('studentLogin').onclick = () => window.location.href = 'student.html';
}
if (document.getElementById('shopkeeperLogin')) {
    document.getElementById('shopkeeperLogin').onclick = () => window.location.href = 'shopkeeper.html';
}

// --- STUDENT: PLACE ORDER ---
const orderBtn = document.getElementById('placeOrder');
if (orderBtn) {
    orderBtn.onclick = async () => {
        const fileInput = document.getElementById('file');
        const file = fileInput.files[0];
        const type = document.getElementById('type').value;
        const copies = document.getElementById('copies').value;
        const pickupTime = document.getElementById('pickupTime').value;

        if (!file || !pickupTime) {
            alert("Please select a file and a pickup time!");
            return;
        }

        orderBtn.disabled = true;
        orderBtn.innerText = "Sending to Shopkeeper...";

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
            try {
                const base64String = reader.result.split(',')[1];

                // STEP 1: SEND FILE TO GOOGLE DRIVE (One-way)
                // 'no-cors' prevents the browser from trying to read the redirect/HTML error
                fetch(SCRIPT_URL, {
                    method: "POST",
                    mode: "no-cors", 
                    body: JSON.stringify({
                        fileBase64: base64String,
                        fileName: file.name,
                        mimeType: file.type
                    })
                });

                // STEP 2: SAVE RECORD TO FIRESTORE
                // This will succeed immediately because your rules are set to public
                await addDoc(collection(db, "orders"), {
                    fileName: file.name,
                    fileUrl: "Stored in Drive Folder", 
                    type: type,
                    copies: copies,
                    pickupTime: pickupTime,
                    status: "Pending",
                    timestamp: new Date()
                });

                alert("Order placed successfully!");
                window.location.href = 'index.html';

            } catch (e) {
                console.error("Database Error:", e);
                alert("Order failed: " + e.message);
                orderBtn.disabled = false;
                orderBtn.innerText = "Place Order";
            }
        };
    };
}

// --- SHOPKEEPER: VIEW ORDERS ---
const ordersDiv = document.getElementById('orders');
if (ordersDiv) {
    const q = query(collection(db, "orders"), orderBy("pickupTime", "asc"));
    
    onSnapshot(q, (snapshot) => {
        ordersDiv.innerHTML = "";
        snapshot.forEach((docSnap) => {
            const order = docSnap.data();
            const id = docSnap.id;

            const card = document.createElement('div');
            card.className = "order-card";
            card.innerHTML = `
                <p><strong>File:</strong> ${order.fileName}</p>
                <p><strong>Pickup At:</strong> <span style="color:red; font-weight:bold;">${order.pickupTime}</span></p>
                <p><strong>Details:</strong> ${order.type}, ${order.copies} copies</p>
                <p><strong>Status:</strong> <span class="status ${order.status.toLowerCase()}">${order.status}</span></p>
                <button onclick="updateStatus('${id}', 'Printing')">Start Printing</button>
                <button onclick="updateStatus('${id}', 'Ready')" style="background:green">Mark Ready</button>
            `;
            ordersDiv.appendChild(card);
        });
    });
}

// Global update function for the status buttons
window.updateStatus = async (id, newStatus) => {
    try {
        const orderRef = doc(db, "orders", id);
        await updateDoc(orderRef, { status: newStatus });
    } catch (e) {
        alert("Error updating status: " + e.message);
    }
};