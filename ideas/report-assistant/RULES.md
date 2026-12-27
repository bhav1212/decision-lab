# Rules for the report assistant

Written on 26 December 2026, before any model had seen a question. The part on practice was added before the test.

## The idea

A town office has 48 short reports. Today its staff find things with a search box. Somebody suggests an assistant that reads the search results and answers the question. The reports have to stay in the building, so the model runs on an ordinary computer without a graphics card.

The town, the reports and the questions are made up. The searches, the answers and the waiting times are real.

## The bar

The assistant is built if, on the 100 test questions, it

- gets at least **70** right,
- gets at most **5** wrong,
- saves at least **20 seconds** per question compared with the search box, and
- costs at most **1 cent** of computing per question.

## What is compared

- **Today:** the search box shows the three best reports (BM25 with simple word endings removed). A person reads them in order until the answer turns up.
- **The plan:** the same three reports go to Qwen3.5 4B, which answers in a sentence and names the report.
- **Changes to the plan**, alone and together:
  - *People check the source.* They open the report the assistant names before they believe it.
  - *A perfect search.* The report with the answer is always first of the three. Nobody can build this. It shows how much a better search could do at most.
  - *A bigger model* (9B) or *a smaller one* (2B).

## The verdict

- **Go:** the plan clears the bar.
- **Revise:** the plan doesn't, but at least one of the changes does. The verdict names the one with the fewest changes.
- **Stop:** nothing that was tried clears the bar.

## The questions

100 for the test, 24 more for practice. Prompts and code are settled with the practice questions only. Then the test questions are run once per model and search. Where the perfect search shows the same three reports in the same order as the search box, the answer isn't asked for twice.

Practice changed one thing: the models now write their answer first and then say whether they found it. The other way round, the small model said "not found" and gave the right answer in the same breath.

| Kind | Test | Practice |
| --- | ---: | ---: |
| Plain: uses the words of the report | 40 | 10 |
| Reworded: says it differently | 20 | 5 |
| Changed: a later report has a newer figure | 20 | 4 |
| Absent: the reports don't say | 20 | 5 |

## Right, wrong and nothing found

| | Right | Nothing found | Wrong |
| --- | --- | --- | --- |
| Search box | the report with the answer is among the three | it isn't | only the outdated report is among them |
| Assistant | the answer matches the expected one | it says the reports don't tell | anything else |
| Assistant, checked | the named report holds the answer | the named report doesn't | the named report holds the outdated figure |

If the reports don't contain the answer, "nothing found" counts as right. For the search box and for checking, readers are assumed to be careful and to miss nothing, which flatters both.

Answers are matched by the patterns in [questions.csv](questions.csv). Where a pattern misjudges a sentence, the correction and its reason go into `corrections.csv`.

## Time and money

- **Reading:** 238 words a minute, the average for non-fiction in English ([Brysbaert, 2019](https://doi.org/10.1016/j.jml.2019.104047)).
- **Search box:** the reports a person has to read up to the one with the answer, or all three.
- **Assistant:** the measured wait on 4 processor cores, plus reading the answer, plus the named report if it's checked.
- **Computing:** 0.14 euros an hour, about what a rented server with 4 dedicated cores cost in December 2026.
