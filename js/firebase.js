// Configuración de Firebase para la web pública y el CRM.
// La apiKey NO es secreta: identifica el proyecto. La seguridad la dan las reglas
// de firestore.rules y storage.rules y el inicio de sesión.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyCrZUtdnW_3nFQt0junuxM_imds_aZPprE",
  authDomain: "eunna-crm.firebaseapp.com",
  projectId: "eunna-crm",
  storageBucket: "eunna-crm.firebasestorage.app",
  messagingSenderId: "662099736735",
  appId: "1:662099736735:web:3ad091c1d370c58fa50aaa",
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

// Correos con acceso al CRM. Debe coincidir con las reglas.
export const ADMINS = ["troiayo@gmail.com", "carlosaraujo@e-unna.com"];
