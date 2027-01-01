# Used by decimo_core.py: the small and the full decimo must print the same.
from decimo import BigInt, BInt


def show(a: BigInt, b: BigInt) raises:
    print(a, b, a + b, a - b, a * b, a // b, a % b, a / b)
    print(a.truncate_divide(b), a.truncate_modulo(b), -a, abs(a))
    print(a == b, a != b, a < b, a <= b, a > b, a >= b, not a)
    var c = a.copy()
    c += b
    c -= 3
    c *= b
    c //= 7
    c %= b
    c += 5
    print(c, a + 1, 2 * b, a - 3, 10 - a, a == 7, a < 7, a > -2, a // 3, a % 10)


def main() raises:
    show(BigInt(-7), BigInt(2))
    show(BigInt(0), BigInt(-12))
    show(BigInt("123456789012345678901234567890"), BigInt("-987654321098765432109"))
    var big: BigInt = 1234567890123456789012345678901234567890
    show(big, BigInt(10) ** 19)
    show(big**30, big**11 + 1)
    show(BigInt(3) ** 9000, BigInt(7) ** 1700)
    var f = BigInt(1)
    for i in range(2, 401):
        f *= i
    print(f, f.number_of_digits(), String(f).byte_length())
    var s = String(BigInt(3) ** 9000)
    print(BigInt(s) == BigInt(3) ** 9000, BigInt("-42"), BigInt("1000"))
    print(Int(BigInt(-99)), BigInt(2) ** BigInt(100), BigInt(5).is_zero())
    print(BigInt(0) == 0, BigInt(1) << 70, (BigInt(1) << 70) >> 65, BigInt.zero(), BInt.one())
    var items: List[BigInt] = [BigInt(1), BigInt(2)]
    print(items[1] * items[1], String(items[0]))
    try:
        print(BigInt(1) // BigInt(0))
    except e:
        print("division error")
    try:
        print(BigInt("12a"))
    except e:
        print("text error")
    try:
        print(Int(BigInt(10) ** 30))
    except e:
        print("too large")
