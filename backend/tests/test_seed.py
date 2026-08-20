from app.models import Activity, Difficulty
from seed.__main__ import derive_difficulty, make_slug


def test_make_slug():
    assert make_slug("Royal Arch Trail!!") == "royal-arch-trail"
    assert make_slug("  ") == "place"


def test_derive_difficulty_hiking():
    assert derive_difficulty({"sac_scale": "hiking"}, Activity.HIKING) == Difficulty.EASY
    assert (
        derive_difficulty({"sac_scale": "demanding_mountain_hiking"}, Activity.HIKING)
        == Difficulty.HARD
    )
    assert derive_difficulty({"sac_scale": "alpine_hiking"}, Activity.HIKING) == Difficulty.EXPERT
    assert derive_difficulty({}, Activity.HIKING) is None


def test_derive_difficulty_mtb():
    assert derive_difficulty({"mtb:scale": "2"}, Activity.MOUNTAIN_BIKING) == Difficulty.MODERATE
    assert derive_difficulty({"mtb:scale": "6"}, Activity.MOUNTAIN_BIKING) == Difficulty.EXPERT


def test_derive_difficulty_climbing():
    assert derive_difficulty({"difficulty": "5.8"}, Activity.CLIMBING) == Difficulty.MODERATE
    assert derive_difficulty({"difficulty": "5.12"}, Activity.CLIMBING) == Difficulty.HARD
