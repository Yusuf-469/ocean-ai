# Decisions

Short notes on the main calls I made and why.

## 1. Plain Python, no agent framework
I have to explain every file in review, so the pipeline is plain Python with a stage runner and an event log. No LangChain, no vector DB server. FAISS runs inside the app.

## 2. Code checks first, LLM second
If code can check something (does the citation exist, is the fact in the answer, did it refuse), code checks it. The model is only used where judgement is needed.

## 3. Native tool calling, JSON as backup
In the early runs no tool was ever called. The model did maths on its own and got a total wrong. I switched to the provider's tool calling and kept the JSON format as a fallback.

## 4. A gap can't justify a tool
The calculator was once attached to "calculate customs duty", even though the documents don't cover customs duty. The tool selector now ignores anything marked unsupported.

## 5. Bigger holdout
With 7 holdout cases the ranges were too wide to mean anything. I moved to about 36 tests per run with 11 held out. The holdout is never used to pick fixes. 11 is still small, so I report the 95% range with every score.

## 6. Three models, three quotas
Groq's free tier has a daily limit per model. The factory runs on gpt-oss-120b, the judge on qwen3.8-27b, and the agent runs locally on Ollama with no daily cap.

## 7. Agent moved from llama3.1:8b to qwen3:8b
llama kept searching the parts table for supplier terms that were in the PDFs. I re-ran both demos with qwen3 on the same tests. HR holdout went 5/11 to 7/11. Procurement dev went 12/25 to 19/25, but its holdout stayed at 7/11 and it used tools much less. The downside is that judge and agent are now both Qwen, so the judge may favour it. The reports say this. The llama runs are still in `runs/before-qwen3/`.

## 8. Keep a fix only if it helps
The repair loop tries one fix at a time and rolls it back unless dev improves. It stops when it has nothing useful left to try.

## 9. I didn't loosen the judge
It looked strict in places, but changing the pass rule just to raise the score would be overfitting. I would only change it if hand labels showed it was wrong. The audit is now labelled: the judge agreed on 19 of 20, and its one miss was too strict, not too lenient. So the pass rule stays.

## 10. Hosting on free tiers
Hugging Face Docker Spaces now need a paid plan, and the app needs about 600 MB, which is over Render's free 512 MB. So the interface is on Vercel using the recorded runs, and live chat is on Streamlit. Hosted chat uses gpt-oss-20b, not the graded model.

## 11. Animation on for everyone
My UI plan turned motion off for people who ask for reduced motion. I changed that so everyone gets the same animated experience. The trade-off is accessibility, and a motion toggle is what I would add next.
