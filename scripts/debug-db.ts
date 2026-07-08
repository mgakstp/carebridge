import { Client } from 'pg';
import { readFileSync } from 'fs';
import { join } from 'path';

async function main() {
  // Load .env manually
  const envPath = join(__dirname, '../.env');
  try {
    const envFile = readFileSync(envPath, 'utf-8');
    for (const line of envFile.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const value = trimmed.slice(eqIdx + 1).trim();
      process.env[key] = value;
    }
  } catch {}

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query('SET search_path TO care_bridge');

  // Delete existing pinned posts to avoid duplicates
  await client.query('DELETE FROM "Post" WHERE "isPinned" = true');
  console.log('✓ Cleared old pinned posts');

  const userId = '5b5424ce-c776-4c1d-b84a-199870263362'; // mkang@mica.or.kr
  
  // Find the actual active patient dynamically rather than hardcoding id = 2
  let patientId = 2; // fallback
  const patRes = await client.query(
    'SELECT id FROM "Patient" WHERE "userId" = $1 AND nickname != \'a\' ORDER BY "updatedAt" DESC LIMIT 1',
    [userId]
  );
  if (patRes.rows.length > 0) {
    patientId = parseInt(patRes.rows[0].id, 10);
  } else {
    const fallbackRes = await client.query(
      'SELECT id FROM "Patient" WHERE "userId" = $1 LIMIT 1',
      [userId]
    );
    if (fallbackRes.rows.length > 0) {
      patientId = parseInt(fallbackRes.rows[0].id, 10);
    }
  }
  console.log(`✓ Targeting Patient ID: ${patientId} for pinned posts`);

  const posts = [
    {
      title: '[Notice] Dietary & Nutrition Guide During Cancer Treatment',
      content: `# Nutrition and Dietary Guide During Cancer Treatment

## 🏠 Cancer Treatment and Nutrition
When you have cancer, your nutritional requirements increase, but side effects such as loss of appetite, indigestion, and malabsorption can easily lead to nutritional deficiencies or weight loss. In addition, treatment side effects from surgery, chemotherapy, or radiation therapy—including vomiting, diarrhea, nausea, and oral mucositis (mouth sores)—can make eating and absorbing nutrients difficult.

### General Dietary Principles During Cancer Treatment:
* **Maintain intake of high-quality protein.**
  High-quality protein is essential for regenerating damaged tissue and recovering from treatment. Aim to consume one type of high-quality protein (such as meat, fish, eggs, or tofu) at every meal.
* **Eat 1 to 2 kinds of vegetables with every meal.**
  Fresh vegetables are excellent sources of vitamins and minerals. Eat a variety of them, keeping the patient's personal preferences in mind.
* **Snacks are also important.**
  If three regular meals do not provide enough calories, make good use of snack times. Supplement insufficient calories using foods like potatoes/sweet potatoes, bread, dumplings, fruit, nutritional porridge, or specialized nutritional drinks.

### Dietary Side Effects and Management During Chemotherapy
Chemotherapy is not a one-time treatment; it is repeated in cycles over a long-term treatment plan. The better you maintain your nutrition, the fewer side effects you will experience, and you will be able to cope with and overcome them much more easily.

> **Important Note for Patients Receiving Oxaliplatin:**
> Patients receiving Oxaliplatin must be extremely careful. For 2 to 3 days after administration, eating cold food or drinking cold water can cause side effects such as a stinging sensation or numbness in the mouth and throat. Avoid cold foods and drinks.`,
    },
    {
      title: '[Notice] Managing Dietary Side Effects & FAQs',
      content: `# Managing Dietary Side Effects During Cancer Treatment

## 🥗 Managing Dietary Side Effects (1–6)

### 1. Loss of Appetite (Anorexia)
Loss of appetite is the most common symptom during chemotherapy, often accompanied by nausea, vomiting, or taste changes, which can drastically reduce food intake.
* **How to cope:**
  * Do not stick to rigid meal times; eat whenever you feel like eating.
  * Even if you eat in small amounts, choose high-calorie, high-protein foods and eat frequently.
  * If your food intake remains insufficient, use commercial nutritional drinks (e.g., New Care, Greenbia).
  * Take a light walk or do gentle exercise before meals if possible to stimulate your appetite.
  * Crackers, dry foods, vegetables, and fruits are usually easier to tolerate.

### 2. Nausea and Vomiting
Nausea can be caused by the tumor itself or by chemotherapy. Although it usually subsides 2 to 3 days after treatment, it severely reduces food intake, so proper management is crucial. If nausea and vomiting are so severe that you cannot eat or drink anything for several days, there is a high risk of dehydration. Consult your healthcare team immediately.
* **How to cope:**
  * Eat small amounts slowly and frequently.
  * When nausea is severe, avoid eating or drinking.
  * Avoid drinking large amounts of water or beverages right before or after meals.
  * Cold foods are better than hot foods, and avoid greasy, strong-smelling, or heavy foods.
  * Avoid moving suddenly after meals, and keep your mouth clean and refreshed.
  * Avoid eating anything 1 to 2 hours before your chemotherapy session.

### 3. Pain in the Mouth and Throat (Mucositis)
Pain in the mouth and throat occurs when chemotherapy triggers oral mucositis or esophagitis, making it difficult to swallow.
* **How to cope:**
  * Eat porridge or softly cooked foods.
  * Take small bites using a small spoon.
  * Avoid hot foods; serve them cold or at room temperature.
  * Avoid foods that irritate the mouth (e.g., spices, rough textures, salty foods).
  * Rinse your mouth frequently to remove food particles and bacteria.
  * Use a straw to drink.

### 4. Diarrhea
Diarrhea is defined as having three or more loose stools a day. It is a common side effect of chemotherapy. Take antidiarrheal medications prescribed by your hospital exactly as directed. However, if diarrhea is severe (6 or more times a day) or accompanied by a fever, notify your medical team immediately.
* **How to cope:**
  * Drink at least 8 glasses of fluids (water or clear beverages) daily.
  * Avoid beverages containing caffeine (coffee, black tea), carbonated drinks, and chocolate.
  * Milk or dairy products can worsen diarrhea; avoid them if necessary.
  * Cook foods softly and eat in small, frequent portions.
  * Eat non-irritating foods (such as scorched rice porridge, regular porridge, boiled potatoes, bananas).
  * Avoid raw vegetables and greasy foods, which are hard to digest.
  * If diarrhea is severe, stick to clear liquids or a liquid diet.

### 5. Constipation
Constipation can occur due to chemotherapy, opioid pain relievers, reduced food intake, or decreased physical activity. Because constipation can sometimes indicate bowel obstruction or other serious conditions, do not use laxatives or enemas without a doctor's prescription. If symptoms are severe, always consult your healthcare team.
* **How to cope:**
  * Drink warm fluids frequently.
  * Eat high-fiber foods (whole grains, fresh vegetables, fresh fruits) regularly.
  * Engage in light exercise, such as daily walking.
  * Maintain regular meals to prevent a drop in overall food intake.

### 6. Weakened Immune System (Neutropenia)
Poor nutritional status or chemotherapy can lower your immune system. During this time, it is crucial to avoid or handle with care foods that could be contaminated with microorganisms, viruses, or fungi, and to focus on proper nutrition to help recover immune function.
* **How to cope:**
  * Avoid undercooked meat, raw fish, and raw shellfish. Make sure everything is fully cooked.
  * Always check expiration dates before consuming food, and store items in the refrigerator.
  * Keep tableware and cooking utensils clean.

---

## ❓ FAQ: What about Folk Remedies or Alternative Therapies?
* **Answer:** Folk remedies and alternative therapies that are not scientifically proven can cause harm to patients. Concentrated forms of folk remedies can cause diarrhea and abdominal pain, or strain the liver and kidneys, leading to severe side effects. This can delay critical treatment or cause significant economic loss. Always consult your healthcare provider before deciding on any folk remedies or alternative therapies.`,
    }
  ];

  const query = `
    INSERT INTO "Post" ("userId", "patientId", title, content, "isPinned", "createdAt", "updatedAt")
    VALUES ($1, $2, $3, $4, true, now(), now())
    RETURNING id, title, "isPinned";
  `;

  for (const post of posts) {
    const res = await client.query(query, [userId, patientId, post.title, post.content]);
    console.log('✓ Post inserted successfully:');
    console.table(res.rows);
  }

  await client.end();
}

main().catch(console.error);
