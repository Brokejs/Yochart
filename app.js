// Firebase config — KEEP EXACTLY AS YOURS
const firebaseConfig = {
  apiKey: "AIzaSyBW5oS6talVMz8ug_Lcd1FeYS56QYC9Sso",
  authDomain: "mychatapp-6a34f.firebaseapp.com",
  projectId: "mychatapp-6a34f",
  storageBucket: "mychatapp-6a34f.firebasestorage.app",
  messagingSenderId: "399898614215",
  appId: "1:399898614215:web:fb0b628a78338ce5f861e2",
  measurementId: "G-24HLGXN4FN"
};

firebase.initializeApp(firebaseConfig);

const db = firebase.firestore();
const auth = firebase.auth();

// UI Elements
const loginBox = document.getElementById("loginBox");
const chatApp = document.getElementById("chatApp");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");
const userList = document.getElementById("userList");
const chat = document.getElementById("chat");
const inputBox = document.getElementById("inputBox");
const msgInput = document.getElementById("msgInput");
const sendBtn = document.getElementById("sendBtn");

let currentChatId = null;

// 🔐 SIGN UPconst usernameInput = document.getElementById("username");

signupBtn.addEventListener("click", () => {
  const username = usernameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();

  if (!username || !email || !password) {
    alert("Please fill all fields");
    return;
  }

  auth.createUserWithEmailAndPassword(email, password)
    .then(cred => {
      // Save username + email in Firestore
      db.collection("users").doc(email).set({
        email: email,
        username: username,
        online: true,
        lastSeen: firebase.firestore.FieldValue.serverTimestamp()
      });
    })
    .catch(err => alert(err.message));
});


// 🔑 LOGIN
loginBtn.addEventListener("click", () => {
  auth.signInWithEmailAndPassword(emailInput.value, passwordInput.value)
    .catch(err => alert(err.message));
});

// 👀 AUTH STATE CHANGE
auth.onAuthStateChanged(user => {
  if (user) {
    loginBox.style.display = "none";
    chatApp.style.display = "block";

    // Save current user to Firestore
    db.collection("users").doc(user.email).set({
      email: user.email,
      online: true,
      lastSeen: firebase.firestore.FieldValue.serverTimestamp()
    });

    // Update status when user leaves
    window.addEventListener("beforeunload", () => {
      db.collection("users").doc(user.email).update({
        online: false,
        lastSeen: firebase.firestore.FieldValue.serverTimestamp()
      });
    });

    // Load user list
    loadUsers();
  } else {
    loginBox.style.display = "block";
    chatApp.style.display = "none";
  }
});

// 🔹 Load all users except current
function loadUsers() {
  db.collection("users").onSnapshot(snapshot => {
    userList.innerHTML = "";
    snapshot.forEach(doc => {
      const data = doc.data();
      const email = doc.id;

      if (email !== auth.currentUser.email) {
        const div = document.createElement("div");
        div.className = "user";

        const status = data.online ? "🟢" : "⚪";
        const lastSeen = data.lastSeen ? new Date(data.lastSeen.seconds * 1000).toLocaleTimeString() : "";

        div.textContent = `${status} ${data.username} ${!data.online ? "(last seen: " + lastSeen + ")" : ""}`;
        div.onclick = () => openChat(email); // use email internally for chatId
        userList.appendChild(div);
      }
    });
  });
}

// 🔹 Open private chat
function openChat(otherUserEmail) {
  const myEmail = auth.currentUser.email;
  currentChatId = [myEmail, otherUserEmail].sort().join("_");

  chat.style.display = "block";
  inputBox.style.display = "flex";
  chat.innerHTML = "";

  db.collection("privateChats")
    .doc(currentChatId)
    .collection("messages")
    .orderBy("time")
    .onSnapshot(snapshot => {
      chat.innerHTML = "";
      snapshot.forEach(doc => {
        const data = doc.data();
        const div = document.createElement("div");
        div.className = "message";
        div.innerHTML = `<strong>${data.user}</strong><br>${data.text}`;
        chat.appendChild(div);
      });
      chat.scrollTop = chat.scrollHeight;
    });
}

// 🔹 Send message in private chat
sendBtn.addEventListener("click", () => {
  const text = msgInput.value.trim();
  if (!text || !currentChatId) return;

  // Get current user's username
  db.collection("users").doc(auth.currentUser.email).get()
    .then(doc => {
      const username = doc.data().username || auth.currentUser.email;
      db.collection("privateChats")
        .doc(currentChatId)
        .collection("messages")
        .add({
          text: text,
          user: username, // show username instead of email
          time: Date.now()
        });
    });

  msgInput.value = "";
});

// 🔹 Update online status every 10s
setInterval(() => {
  const user = auth.currentUser;
  if (user) {
    db.collection("users").doc(user.email).update({
      online: true,
      lastSeen: firebase.firestore.FieldValue.serverTimestamp()
    });
  }
}, 10000);

console.log("🔐 STEP 4 — Login, Private chat, Online status ready");
snapshot.forEach(doc => {
  const data = doc.data();
  const div = document.createElement("div");
  div.className = "message";

  // Differentiate sender
  div.classList.add(data.user === currentUsername ? "me" : "other");
  div.innerHTML = `<strong>${data.user}</strong><br>${data.text}`;
  chat.appendChild(div);
});
db.collection("users").doc(email).set({
  email: email,
  username: username,
  photoURL: profileInput.value || "default-profile.png",
  online: true,
  lastSeen: firebase.firestore.FieldValue.serverTimestamp()
});
div.innerHTML = `
  <img src="${data.photoURL || 'default-profile.png'}" class="profile-pic">
  <strong>${data.user}</strong><br>${data.text}
`;
msgInput.addEventListener("input", () => {
  if (!currentChatId) return;
  const typingRef = db.collection("privateChats").doc(currentChatId).collection("typing").doc(auth.currentUser.email);
  typingRef.set({ typing: msgInput.value.length > 0 });
});

// Show who is typing
db.collection("privateChats").doc(currentChatId).collection("typing").onSnapshot(snapshot => {
  let typingUsers = [];
  snapshot.forEach(doc => {
    if (doc.id !== auth.currentUser.email && doc.data().typing) typingUsers.push(doc.id);
  });
  const indicator = document.getElementById("typingIndicator");
  indicator.textContent = typingUsers.length > 0 ? `${typingUsers.join(", ")} is typing...` : "";
});