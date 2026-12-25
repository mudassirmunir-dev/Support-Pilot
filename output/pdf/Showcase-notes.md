# SupportPilot showcase

## 0:00–0:20  •  Introduction
Assalam-o-Alaikum everyone. I’m Mudassir Munir. I worked on AI and integration for SupportPilot. Muhammad Huzaifa worked on the backend and database, and Syed Zohaib Shah worked on the frontend and user experience. Let me start with a question from a customer.

Q&A • What did you personally build?
I worked on connecting PDF retrieval, model calls and evidence checks to the application, and evaluating the answers.

## 0:20–1:00  •  Problem
Imagine you order a pair of shoes online. They arrive, you try them on, and they’re too small. You ask the store, “What if I get the wrong size?”
The store has already written the answer. It’s on page two of a five-page document, under “size exchange.” You might never search for those exact words. And if you wait for a reply, you could miss the deadline.
We built SupportPilot so customers can check the rule immediately and small support teams can spend their time on unusual cases.

Q&A • Why use RAG?
We can replace an outdated policy and rebuild its search index without training a new model. We also have a specific source to show the customer.

## 1:00–3:00  •  Approach
RAG stands for retrieval-augmented generation. Think of an open-book exam. First, find the right paragraph. Then use it to answer the question and show where you found it.
There are two stages. The first happens when a business uploads a PDF. We use a Python library called PyMuPDF to read each page. We keep the page number so we can cite it later.
We split the text into small pieces called chunks. Each chunk contains up to 200 tokens. A token can be a word or part of a word. We repeat 30 tokens between neighboring chunks so a rule near the boundary keeps some context.
Next, a model called MiniLM turns each chunk into a list of 384 numbers. That list is called an embedding. It helps us compare meanings even when the words are different.
The second stage starts when a customer asks a question. We use the same model to turn the question into numbers. Inside PostgreSQL, an extension called pgvector compares the direction of those lists. We call that cosine similarity.
We search only the published documents for that business. Gemini then picks a supporting quote from the passages. Python checks that the quote appears in the source and attaches the page number. Groq can provide a second check if Gemini misses something.
This matters because a paragraph can sound relevant and still fail to answer the question. Let’s see what that looks like.

Q&A • What do the 384 values represent?
They are learned features from all-MiniLM-L6-v2. They work together. Each number does not have a simple label.
Q&A • How is cosine similarity calculated?
Divide the dot product by the product of the two vector lengths. For unit vectors, it is just the dot product. Higher similarity suggests a better match, not proof.
Q&A • Does quote verification stop all mistakes?
No. A real quote can still be about the wrong situation. We need relevance checks and human evaluation too.

## 3:00–5:00  •  Live demo
[Open the Khyber Sole link. If the network fails, use the screenshots on this slide.]
First, let’s try Khyber Sole, a footwear store. I’ll ask the question the way I would actually type it as a customer.
[Type “What if I get the wrong size?” and wait.]
Notice that I didn’t use the words “exchange policy.” Look at the answer and the page number together.
[Point to the evidence. Use the screenshot if the live answer differs.]
In the example here, the customer can request a size exchange or replacement within seven days of delivery. The source is page two. That wording matters. It tells us when the seven days start, and it doesn’t promise a cash refund.
[Return to the slide and open the SupportPilot link.]
Now I’m switching businesses. SupportPilot uses its own assistant to answer questions about its plans.
[Ask “How many PDFs can I upload without paying?” Pause for the response.]
Here, “without paying” means the Free plan. The example shows five documents per workspace, with the source on page one.
[Show the two screenshots together.]
Both questions went through the same process. What changed was the set of documents the assistant could search. If the published rules don’t settle a question, the team can take it as a ticket. We measured that behavior separately.

Q&A • Can the assistant track my private order?
This public chat searches published documents. A personal order lookup would require a separate authenticated integration.
Backup links
https://supportpilot.up.railway.app/help/khyber-sole
https://supportpilot.up.railway.app/help/supportpilot

## 5:00–6:00  •  Results
We tested ten questions using two sample stores. One store allowed returns within fourteen days. The other allowed thirty. That gave us a simple way to catch an answer from the wrong store.
Six questions had clear answers. For all six, Pilot gave the expected answer and cited the correct page.
For two other questions, the information was missing. For the last two, the rules conflicted. Pilot held back in all four cases.
The median response time was about one point one two seconds across those ten cases.
We reused the questions from day four to check the release. That tells us how the system handled familiar cases. We still need fresh questions to measure how well it handles new wording.

Q&A • Why not claim 100% accuracy?
The sample was small and reused. Six cases measured answer correctness and four measured escalation. They are different tasks.
Q&A • Is 1.12 seconds the model speed?
No. The median covers seven live calls and three local decisions. It is the middle response time across the test set.

## 6:00–7:00  •  Lessons
Remember the customer who received the wrong size? In an earlier version, Pilot opened a ticket even though the rule was right there on page two.
We traced the problem back to search. The exchange rule ranked too low, so the model never got to read it.
We expanded the review from three passages to up to sixteen and added a second model check. On that example, Pilot found the seven-day rule and showed the right page.
There’s a trade-off. Reading more passages can take longer, and a long document can still hide a rule further down.
Our next step is to test longer PDFs with questions written by people outside our team. We want to count how often the right passage gets missed.
Thank you. We’re happy to take questions.

Q&A • Why not send the entire PDF?
More text increases processing cost and can distract the model. We want to measure how often the expected passage appears among the top results, called recall at K.
Q&A • What happens if a provider fails?
Groq can back up Gemini. A failed search or provider outage does not prove a rule is missing. An incomplete review should not trigger a missing-policy ticket.
Q&A • What about scanned PDFs?
A page containing only an image needs optical character recognition before text retrieval can work reliably.
