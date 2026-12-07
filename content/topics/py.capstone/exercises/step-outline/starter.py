import csv


# The sample log
def write_sample(path):
    """Write the sample hiking log."""
    with open(path, "w") as f:
        f.write("date,trail,km,minutes\n")
        f.write("2026-03-07,Ridge Loop,8.4,150\n")
        f.write("2026-03-21,Lake Shore,5.5,80\n")
        f.write("2026-04-04,Ridge Loop,far,160\n")
        f.write("2026-04-18,Summit Path,12.5,290\n")
        f.write("2026-04-25,,6.0,95\n")
        f.write("2026-05-02,Lake Shore,5.5,77\n")
        f.write("26-05-09,Mill Lane,7.2,100\n")
        f.write("2026-05-16,Ridge Loop,8.4,2h20\n")
        f.write("2026-05-30,Mill Lane,7.2,104\n")


# Reading the file: read_rows


# One row: parse_hike


# Every row: good_hikes, problems


# The tests: test_parse_hike


# The program: main


if __name__ == "__main__":
    test_parse_hike()
    main()
