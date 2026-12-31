// Уся робота зі збереженням тут. Щоб підключити базу даних,
// замініть тіло цих чотирьох функцій на запити до вашого сервера.
const KEY = "bill";

async function loadBill() {
  const v = localStorage.getItem(KEY);
  return v ? JSON.parse(v) : null;
}

async function saveBill(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

// Повертає { id }, де id використовується як адреса картинки.
async function uploadPhoto(blob) {
  const id = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
  return { id };
}

async function deletePhoto(id) {}
