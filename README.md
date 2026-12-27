# AI Product Decision Lab

![Status: alpha](https://img.shields.io/badge/status-alpha-0f3d30)

Turn an AI feature idea into go, revise or stop, by testing it against the simple way.

[Try the demo](https://bhaveshjain.com/decision-lab)

![Three bars set by a visitor. The assistant misses the one for wrong answers, so the verdict is revise: it would pass with a bigger model](docs/demo.png)

## How it works

1. Write down the idea, what people use today, and the bar: how many right answers it must give, how many wrong ones you accept, how much time it must save and what it may cost.
2. Test the plan and a few changes to it on the same questions as today's way.
3. Get a verdict.

| Verdict | Meaning |
| --- | --- |
| **Go** | The plan clears the bar. |
| **Revise** | It doesn't, but a change that was tested does. The verdict names the smallest one. |
| **Stop** | Nothing that was tested clears it. |

## The example

A town office has 48 reports and a search box. Should it build an assistant that reads the search results and answers the question? The town, reports and questions are made up, so no model can know the answers from elsewhere. The answers and waiting times are real, from three sizes of Qwen3.5 on four processor cores.

```sh
git clone https://github.com/bhav1212/decision-lab.git
cd decision-lab
node src/cli.js ideas/report-assistant
```

You need Node 22 or newer and nothing else.

```text
GO

Let an AI answer questions from our reports, instead of searching them

                                         right    wrong  nothing  seconds    saves    cents
  the bar                                 ≥ 70      ≤ 5                       ≥ 20      ≤ 1
  search box (today)                        94        0        6       47                  
✓ 4B (plan)                                 92        2        6       13       34     0.04
✗ 4B, checked                               94        0        6       34       13     0.04
✓ 4B, perfect search                        97        3        0       13       34     0.04
✗ 4B, perfect search, checked              100        0        0       36       11     0.04
✓ 9B                                        94        0        6       18       30     0.06
✗ 9B, checked                               94        0        6       38        9     0.06
✓ 9B, perfect search                        97        2        1       18       29     0.06
✗ 9B, perfect search, checked               98        1        1       40        7     0.06
✓ 2B                                        88        4        8        6       41     0.02
✓ 2B, checked                               90        2        8       26       21     0.02
✗ 2B, perfect search                        88       10        2        6       41     0.02
✗ 2B, perfect search, checked               91        7        2       28       19     0.02

Drawing the questions again would give the same verdict 99 times in 100.
```

- **Faster, not better.** The search box finds a little more and never misleads. The assistant saves 34 seconds of reading per question, for 2 wrong answers in 100.
- **It can't know what the search misses.** The search box didn't show the right report for any of the 6 questions it left open.
- **Checking every source eats up the gain.** It catches both mistakes, but only 13 seconds are left.
- **A better search made the small model worse.** Where an old report and a new one disagree, it tends to believe the one it reads last, and the better search puts the newest first.

The [rules](ideas/report-assistant/RULES.md) and the bar were committed before any model saw a question.

## Your own idea

Make a folder with two files. `idea.json` holds the bar and the options:

```json
{
  "idea": "Sort incoming post with AI",
  "today": "rules",
  "plan": "small model",
  "options": {
    "small model": [],
    "large model": ["a bigger model"]
  },
  "bar": { "right": 90, "wrong": 3, "saves": 10, "cents": 1 }
}
```

Each option lists how it differs from the plan. `results.csv` has one row per item and option, including today's way:

```csv
item,option,outcome,seconds,cents
letter-1,rules,right,40,0
letter-1,small model,wrong,3,0.02
```

The outcome is `right`, `wrong` or `none` (nothing found, and the person can see that). `right` and `wrong` in the bar count per 100 items, `saves` is seconds per item compared with today, and `cents` is the cost per item.

`node src/cli.js <folder>` prints the verdict. The exit code is 0 for go, 2 for revise, 3 for stop and 1 for an error.

## Run the example again

Start [llama.cpp](https://github.com/ggml-org/llama.cpp) with a model, then ask the questions and score the answers:

```sh
llama-server -m qwen3.5-4b-q4_k_m.gguf -c 4096 -np 1 -t 4 --port 8080 --jinja --reasoning-budget 0
node ideas/report-assistant/ask.js 4B usual
npm run score
npm run demo
```

Finished questions are skipped, so delete the file in [answers](ideas/report-assistant/answers) first. The models were the Q4_K_M files `ai/qwen3.5:2b`, `4b` and `9b` from Docker Hub, run on llama.cpp commit 3bc92c8.

## What to make of it

- **It's one test.** 100 questions, 48 short reports and one family of models. The mix of questions was chosen by hand, and another mix changes the numbers.
- **The readers are ideal.** They read everything at 238 words a minute and never overlook the answer. That flatters the search box and the checking.
- **No wrong answer in 100 isn't none.** It can still mean 3 in 100 in the long run.
- **The confidence covers the questions, not the plan.** It redraws the same 100 questions. It can't know about questions nobody thought of.
- **A go is about the test.** Whether people want the feature is another question.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
