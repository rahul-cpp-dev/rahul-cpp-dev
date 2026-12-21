# Rahul

**B.Tech student in Electronics and Computer Engineering · GJUST, Hisar**

I use C++ on Linux to explore how data structures affect performance. I’m especially interested in how trading systems process bursts of market data.

## Selected projects

| Project | Built with | What to look for |
| --- | --- | --- |
| [Snake](https://github.com/rahul-cpp-dev/snakegame) | JavaScript, HTML Canvas | The snake moves one square at a time, wraps around the board and grows when it eats. |
| [Résumé builder](https://github.com/rahul-cpp-dev/Resume_genator) | JavaScript, Bootstrap | A form turns education, experience and skills into a printable résumé with a photo. |
| [Two-player Pong](https://github.com/rahul-cpp-dev/python/blob/main/PongGame.py) | Python, Turtle | Two players share a keyboard. The game tracks paddle collisions, ball movement and scores. |

## A C++ experiment I’d like to try

In [Snake’s movement loop](https://github.com/rahul-cpp-dev/snakegame/blob/main/snake.js#L79-L107), each move adds a new head at the front of an array. The tail comes off unless the snake eats.

How much does that update cost as the snake grows? I’d like to replay the same moves using `std::vector` and `std::deque` in C++ and time just the body updates, leaving out the drawing code.

---

**Open to software engineering internships** in C++ and systems programming.
